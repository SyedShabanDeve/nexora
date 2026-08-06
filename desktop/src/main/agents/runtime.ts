import { randomUUID } from "node:crypto";
import type { AgentId, ChatMessage, RuntimeEvent, Settings, TaskItem } from "../../shared/types";
import type { ApprovalAsk } from "../tools";
import { PERSONAS } from "./personas";
import { route } from "./orchestrator";
import { buildTools } from "../tools";
import { ProviderError, createProvider, type Turn } from "../providers";
import { clearSession, loadSession, saveSession } from "../store";

type Emit = (event: RuntimeEvent) => void;

/**
 * One slot per resident. Agents run concurrently — Vera can be sorting files
 * while Kai reads code — and each keeps its own FIFO of pending prompts so the
 * user can queue work without waiting for anyone.
 */
type Slot = {
  history: Turn[];
  queue: string[];
  running: boolean;
  aborter: AbortController | null;
};

const AGENT_IDS: AgentId[] = ["aria", "kai", "vera", "orion"];

const emptySlot = (): Slot => ({ history: [], queue: [], running: false, aborter: null });

const emptySlots = (): Record<AgentId, Slot> => ({
  aria: emptySlot(),
  kai: emptySlot(),
  vera: emptySlot(),
  orion: emptySlot(),
});

/**
 * Small local models routinely ignore the tool channel and write the call into
 * their prose instead. The Ollama adapter recovers from that, but saying it
 * plainly in the prompt reduces how often it happens in the first place.
 */
const LOCAL_MODEL_DISCIPLINE = `
## Tool discipline
Call tools through the tool-calling channel only. Never write a tool call as
JSON in your reply — that text is shown to the user, and the call will not run.
Take one step at a time: make a call, read the result, then decide the next
step. When you have the answer, reply in plain prose with no JSON at all.
`.trim();

/**
 * Replies are read aloud by a text-to-speech voice, so the language the user
 * picked has to reach the model — a Roman-Urdu voice reading English text is
 * worse than either done properly.
 */
const LANGUAGE_RULE: Record<string, string> = {
  en: `
## Language
Reply in English, whatever language the user writes in.
`.trim(),
  ur: `
## Language
Reply in Roman Urdu — Urdu written in the Latin alphabet, the way people
actually type it in chat. Not Arabic script, and not English. Keep technical
terms, file names and paths in English; there is no point translating those.
Your reply is read aloud, so write how you would speak.
`.trim(),
};

export class AgentRuntime {
  private slots = emptySlots();
  /** Approval prompts waiting on the user, keyed by request id. */
  private pending = new Map<string, (allowed: boolean) => void>();
  /** What the user saw, kept so a restart can restore the chat panel. */
  private transcript: ChatMessage[] = [];

  constructor(
    private emit: Emit,
    private getSettings: () => Settings,
    private getKey: (provider: Settings["provider"]) => string | null,
  ) {
    // Pick up where the last session left off — both what the agents
    // remember and what the user was looking at.
    const saved = loadSession();
    for (const id of AGENT_IDS) this.slots[id].history = saved.histories[id] ?? [];
    this.transcript = saved.transcript;
  }

  /** The chat panel seeds itself from this on boot. */
  getTranscript(): ChatMessage[] {
    return this.transcript;
  }

  private persist() {
    const histories = {} as Record<AgentId, Turn[]>;
    for (const id of AGENT_IDS) histories[id] = this.slots[id].history;
    saveSession(histories, this.transcript);
  }

  private record(message: ChatMessage) {
    this.transcript.push(message);
    this.persist();
  }

  get isRunning() {
    return AGENT_IDS.some((id) => this.slots[id].running);
  }

  /** Called by the renderer when the user answers an approval prompt. */
  resolveApproval(id: string, allowed: boolean) {
    const resolve = this.pending.get(id);
    if (!resolve) return;
    this.pending.delete(id);
    this.emit({ type: "approval:resolved", id });
    resolve(allowed);
  }

  /**
   * Blocks the agent until the user answers. If the run is cancelled while a
   * prompt is open the promise resolves false, so a pending approval can
   * never leave an agent wedged forever.
   */
  private ask(agentId: AgentId, request: ApprovalAsk, signal: AbortSignal): Promise<boolean> {
    if (signal.aborted) return Promise.resolve(false);

    const id = randomUUID();
    return new Promise<boolean>((resolve) => {
      const settle = (allowed: boolean) => {
        signal.removeEventListener("abort", onAbort);
        resolve(allowed);
      };
      const onAbort = () => {
        this.pending.delete(id);
        this.emit({ type: "approval:resolved", id });
        settle(false);
      };
      signal.addEventListener("abort", onAbort, { once: true });

      this.pending.set(id, settle);
      this.emit({ type: "approval:request", request: { ...request, id, agentId } });
    });
  }

  resetConversations() {
    this.cancel();
    this.slots = emptySlots();
    this.transcript = [];
    clearSession();
    for (const id of AGENT_IDS) {
      this.emit({ type: "agent:queue", agentId: id, depth: 0 });
      this.emit({ type: "agent:status", agentId: id, status: "idle" });
    }
  }

  /** Stops every running agent and drops anything still queued. */
  cancel() {
    for (const id of AGENT_IDS) {
      const slot = this.slots[id];
      slot.queue.length = 0;
      // Aborting fires the abort listener on any open approval, which
      // resolves it false and unblocks the tool that was waiting.
      slot.aborter?.abort();
      this.emit({ type: "agent:queue", agentId: id, depth: 0 });
    }
  }

  /**
   * Accepts a prompt and returns immediately. The caller never waits for the
   * agent — work is queued to whichever resident fits and drained in order.
   */
  send(prompt: string, pinned?: AgentId): void {
    const agentId = route(prompt, pinned);
    const slot = this.slots[agentId];

    // Recorded here rather than in the renderer so a prompt queued moments
    // before a crash is still in the transcript on the way back up.
    this.record({ id: randomUUID(), role: "user", text: prompt, createdAt: Date.now() });

    slot.queue.push(prompt);
    this.emit({ type: "agent:queue", agentId, depth: slot.queue.length });

    if (!slot.running) void this.drain(agentId);
  }

  private async drain(agentId: AgentId): Promise<void> {
    const slot = this.slots[agentId];
    if (slot.running) return;
    slot.running = true;

    try {
      while (slot.queue.length > 0) {
        const prompt = slot.queue.shift()!;
        this.emit({ type: "agent:queue", agentId, depth: slot.queue.length });
        await this.runOne(agentId, prompt);
      }
    } finally {
      slot.running = false;
      slot.aborter = null;
      this.emit({ type: "agent:status", agentId, status: "idle" });
    }
  }

  private async runOne(agentId: AgentId, prompt: string): Promise<void> {
    const slot = this.slots[agentId];
    const persona = PERSONAS[agentId];
    const settings = this.getSettings();
    const runId = randomUUID();
    const messageId = randomUUID();

    slot.aborter = new AbortController();
    const signal = slot.aborter.signal;

    this.emit({ type: "run:start", runId, agentId, messageId });
    this.emit({ type: "agent:status", agentId, status: "thinking" });

    const openTasks = new Set<string>();
    const toolsets = buildTools({
      workspaceRoot: settings.workspaceRoot,
      confirm: (request) => this.ask(agentId, request, signal),
      onCall: (label, detail) => {
        const task: TaskItem = {
          id: randomUUID(),
          agentId,
          label,
          detail,
          state: "running",
          startedAt: Date.now(),
        };
        openTasks.add(task.id);
        this.emit({ type: "task:new", task });
        this.emit({ type: "agent:status", agentId, status: "working" });
        return task.id;
      },
      onResult: (taskId, ok, detail) => {
        openTasks.delete(taskId);
        this.emit({ type: "task:update", id: taskId, state: ok ? "done" : "failed", detail });
      },
    });

    const history = slot.history;
    history.push({ role: "user", text: prompt });

    let sawText = false;
    // Mirrors exactly what streamed to the chat panel, so a restored
    // transcript reads the same as the one the user was looking at.
    let reply = "";
    let thinking = "";

    try {
      const provider = createProvider(settings.provider, {
        apiKey: this.getKey(settings.provider),
        ollamaUrl: settings.ollamaUrl,
      });

      // "auto" leaves the persona's own rule in place: match whatever the
      // user wrote in. An explicit choice overrides it.
      const parts = [persona.system];
      if (LANGUAGE_RULE[settings.language]) parts.push(LANGUAGE_RULE[settings.language]);
      if (settings.provider === "ollama") parts.push(LOCAL_MODEL_DISCIPLINE);
      const system = parts.join("\n\n");

      await provider.run({
        system,
        history,
        tools: [...toolsets[agentId]],
        model: settings.models[settings.provider],
        effort: settings.effort,
        signal,
        maxIterations: 12,
        callbacks: {
          onText: (delta) => {
            if (!sawText) {
              sawText = true;
              this.emit({ type: "agent:status", agentId, status: "reporting" });
            }
            reply += delta;
            this.emit({ type: "message:delta", messageId, delta });
          },
          onThinking: (delta) => {
            thinking += delta;
            this.emit({ type: "message:thinking", messageId, delta });
          },
        },
      });

      this.record({
        id: messageId,
        role: "agent",
        agentId,
        text: reply,
        thinking: thinking || undefined,
        createdAt: Date.now(),
      });

      this.emit({ type: "message:done", messageId });
      this.emit({ type: "run:end", runId, agentId });
    } catch (err) {
      for (const id of openTasks) {
        this.emit({ type: "task:update", id, state: "failed" });
      }
      // Roll the thread back to its last valid shape so the next send works.
      while (history.length > 0 && history[history.length - 1].role !== "assistant") {
        history.pop();
      }

      const message = describe(err);
      // Whatever streamed before the failure is worth keeping — a half
      // answer plus the reason it stopped beats a gap in the transcript.
      if (reply) {
        this.record({ id: messageId, role: "agent", agentId, text: reply, createdAt: Date.now() });
      }
      this.record({
        id: randomUUID(),
        role: "system",
        agentId,
        text: message,
        createdAt: Date.now(),
        error: true,
      });

      this.emit({ type: "message:done", messageId });
      this.emit({ type: "run:error", runId, agentId, message });
    }
  }
}

function describe(err: unknown): string {
  if (err instanceof ProviderError) return err.message;
  if (err instanceof Error) return err.name === "AbortError" ? "Stopped." : err.message;
  return String(err);
}
