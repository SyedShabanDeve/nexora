import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AgentId,
  ApprovalRequest,
  AgentStatus,
  ChatMessage,
  ModelList,
  OllamaStatus,
  ProviderId,
  RuntimeEvent,
  SettingsPatch,
  SetupState,
  TaskItem,
} from "@shared/types";

const IDLE_STATUS: Record<AgentId, AgentStatus> = {
  aria: "idle",
  kai: "idle",
  vera: "idle",
  orion: "idle",
};

const NO_QUEUE: Record<AgentId, number> = { aria: 0, kai: 0, vera: 0, orion: 0 };

let seq = 0;
const localId = () => `local-${++seq}`;

/**
 * Single source of truth for the renderer. Subscribes to the main process
 * event stream and folds it into chat, task and agent state.
 */
export function useRuntime() {
  const bridge = window.nexora;
  if (!bridge) {
    throw new Error(
      "Nexora desktop bridge is missing. Start the app through Electron instead of opening the renderer URL directly.",
    );
  }

  const [setup, setSetup] = useState<SetupState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [status, setStatus] = useState<Record<AgentId, AgentStatus>>(IDLE_STATUS);
  const [queued, setQueued] = useState<Record<AgentId, number>>(NO_QUEUE);
  const [notice, setNotice] = useState<string | null>(null);
  /** Agent ids with a run in flight — several can be working at once. */
  const [active, setActive] = useState<AgentId[]>([]);
  /** Approval prompts waiting on the user, oldest first. */
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);

  // Deltas arrive far faster than React should re-render, so text is buffered
  // and flushed on an animation frame.
  const buffers = useRef(new Map<string, { text: string; thinking: string }>());
  const frame = useRef<number | null>(null);

  const flush = useCallback(() => {
    frame.current = null;
    const pending = buffers.current;
    if (pending.size === 0) return;
    const snapshot = new Map(pending);
    pending.clear();

    setMessages((prev) =>
      prev.map((m) => {
        const add = snapshot.get(m.id);
        if (!add) return m;
        return {
          ...m,
          text: m.text + add.text,
          thinking: (m.thinking ?? "") + add.thinking,
        };
      }),
    );
  }, []);

  const queue = useCallback(
    (messageId: string, field: "text" | "thinking", delta: string) => {
      const entry = buffers.current.get(messageId) ?? { text: "", thinking: "" };
      entry[field] += delta;
      buffers.current.set(messageId, entry);
      if (frame.current === null) {
        frame.current = requestAnimationFrame(flush);
      }
    },
    [flush],
  );

  useEffect(() => {
    bridge.getSetup().then(setSetup);
  }, [bridge]);

  // Restore the last session's conversation. Prepended rather than replaced,
  // in case an agent has already started streaming into the new run.
  useEffect(() => {
    let cancelled = false;
    bridge.getTranscript().then((saved) => {
      if (cancelled || saved.length === 0) return;
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...saved.filter((m) => !seen.has(m.id)), ...prev];
      });
    });
    return () => {
      cancelled = true;
    };
  }, [bridge]);

  useEffect(() => {
    const off = bridge.onEvent((event: RuntimeEvent) => {
      switch (event.type) {
        case "run:start":
          setActive((prev) =>
            prev.includes(event.agentId) ? prev : [...prev, event.agentId],
          );
          setMessages((prev) => [
            ...prev,
            {
              id: event.messageId,
              role: "agent",
              agentId: event.agentId,
              text: "",
              createdAt: Date.now(),
              streaming: true,
            },
          ]);
          break;

        case "agent:status":
          setStatus((prev) => ({ ...prev, [event.agentId]: event.status }));
          break;

        case "agent:queue":
          setQueued((prev) => ({ ...prev, [event.agentId]: event.depth }));
          break;

        case "message:delta":
          queue(event.messageId, "text", event.delta);
          break;

        case "message:thinking":
          queue(event.messageId, "thinking", event.delta);
          break;

        case "message:done":
          flush();
          setMessages((prev) =>
            prev.map((m) => (m.id === event.messageId ? { ...m, streaming: false } : m)),
          );
          break;

        case "task:new":
          setTasks((prev) => [event.task, ...prev].slice(0, 60));
          break;

        case "task:update":
          setTasks((prev) =>
            prev.map((t) =>
              t.id === event.id
                ? { ...t, state: event.state, detail: event.detail ?? t.detail, endedAt: Date.now() }
                : t,
            ),
          );
          break;

        case "approval:request":
          setApprovals((prev) => [...prev, event.request]);
          break;

        case "approval:resolved":
          setApprovals((prev) => prev.filter((a) => a.id !== event.id));
          break;

        case "run:end":
          setActive((prev) => prev.filter((id) => id !== event.agentId));
          break;

        case "run:error":
          setActive((prev) => prev.filter((id) => id !== event.agentId));
          setMessages((prev) => [
            ...prev,
            {
              id: localId(),
              role: "system",
              agentId: event.agentId,
              text: event.message,
              createdAt: Date.now(),
              error: true,
            },
          ]);
          break;
      }
    });

    return () => {
      off();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [bridge, queue, flush]);

  /**
   * Never blocks. The main process queues the prompt against whichever agent
   * fits, so the user can keep typing while the crew works.
   */
  const send = useCallback(async (prompt: string, pinned?: AgentId) => {
    const text = prompt.trim();
    if (!text) return;

    setMessages((prev) => [
      ...prev,
      { id: localId(), role: "user", text, createdAt: Date.now() },
    ]);

    const result = await bridge.send(text, pinned);
    if (!result.ok) {
      setMessages((prev) => [
        ...prev,
        {
          id: localId(),
          role: "system",
          text: result.error ?? "Something went wrong.",
          createdAt: Date.now(),
          error: true,
        },
      ]);
    }
  }, [bridge]);

  const saveKey = useCallback(async (provider: ProviderId, key: string) => {
    const result = await bridge.saveKey(provider, key);
    if (result.ok) setSetup(await bridge.getSetup());
    return result;
  }, [bridge]);

  const probeOllama = useCallback(async (): Promise<OllamaStatus> => {
    return bridge.probeOllama();
  }, [bridge]);

  const respondToApproval = useCallback((id: string, allowed: boolean) => {
    // Drop it locally straight away so the prompt closes without waiting on
    // the round trip; main echoes approval:resolved to confirm.
    setApprovals((prev) => prev.filter((a) => a.id !== id));
    void bridge.respondToApproval(id, allowed);
  }, [bridge]);

  const listModels = useCallback(
    async (provider: ProviderId): Promise<ModelList> => bridge.listModels(provider),
    [bridge],
  );

  const updateSettings = useCallback(async (patch: SettingsPatch) => {
    // Main wipes every agent's memory when the model behind them changes —
    // a thread containing one backend's tool calls can't be replayed into
    // another's. Say so, rather than leaving a conversation on screen that
    // the crew no longer remembers any of.
    const wipes = Boolean(patch.provider || patch.models || patch.workspaceRoot);

    const settings = await bridge.saveSettings(patch);
    setSetup((prev) => (prev ? { ...prev, settings } : prev));

    if (wipes) {
      setTasks([]);
      setMessages([
        {
          id: localId(),
          role: "system",
          text: "Engine changed — the crew starts fresh. Their previous memory can't carry across models.",
          createdAt: Date.now(),
        },
      ]);
    }
  }, [bridge]);

  const pickWorkspace = useCallback(async () => {
    const picked = await bridge.pickWorkspace();
    if (picked) {
      setSetup(await bridge.getSetup());
      setNotice(`Workspace set to ${picked}`);
      window.setTimeout(() => setNotice(null), 4000);
    }
  }, [bridge]);

  const signOut = useCallback(async (provider: ProviderId) => {
    await bridge.clearKey(provider);
    setMessages([]);
    setTasks([]);
    setSetup(await bridge.getSetup());
  }, [bridge]);

  const clearChat = useCallback(async () => {
    await bridge.reset();
    setMessages([]);
    setTasks([]);
  }, [bridge]);

  const openTaskCount = useMemo(
    () => tasks.filter((t) => t.state === "running").length,
    [tasks],
  );

  const busy = active.length > 0;
  const queuedTotal = useMemo(
    () => Object.values(queued).reduce((sum, n) => sum + n, 0),
    [queued],
  );

  /** True once the currently selected provider is usable. */
  const ready = useMemo(() => {
    if (!setup) return false;
    return setup.hasKey[setup.settings.provider] === true;
  }, [setup]);

  return {
    setup,
    ready,
    probeOllama,
    listModels,
    messages,
    tasks,
    status,
    queued,
    queuedTotal,
    busy,
    active,
    notice,
    openTaskCount,
    approvals,
    pendingApproval: approvals[0] ?? null,
    respondToApproval,
    send,
    cancel: bridge.cancel,
    saveKey,
    updateSettings,
    pickWorkspace,
    signOut,
    clearChat,
  };
}

export type Runtime = ReturnType<typeof useRuntime>;
