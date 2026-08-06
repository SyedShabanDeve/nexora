import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RuntimeEvent, Settings } from "../../shared/types";
import type { RunOptions } from "../providers/types";

/**
 * Persistence is the difference between "the crew remembers you" and a fresh
 * install every launch, and it spans four files — runtime, store, IPC,
 * renderer. These tests drive the runtime against a fake provider so the
 * wiring is actually exercised rather than assumed: a real one needs an API
 * key and a network.
 */

let dir = "";

vi.mock("electron", () => ({
  app: { getPath: () => dir },
  shell: { openPath: async () => "", showItemInFolder: () => {} },
}));

/** Replies with fixed text, and records the history it was handed. */
let reply = "Done.";
let seenHistory: unknown[] = [];

vi.mock("../providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../providers")>();
  return {
    ...actual,
    createProvider: () => ({
      id: "gemini" as const,
      async run(options: RunOptions) {
        seenHistory = [...options.history];
        options.callbacks.onText(reply);
        options.history.push({ role: "assistant", text: reply });
      },
    }),
  };
});

const { AgentRuntime } = await import("./runtime");
const { saveNow } = await import("../store");

const SETTINGS: Settings = {
  workspaceRoot: "C:\\work",
  provider: "gemini",
  models: { anthropic: "claude-opus-5", gemini: "gemini-2.5-flash", ollama: "qwen2.5:7b" },
  effort: "medium",
  ollamaUrl: "http://127.0.0.1:11434",
  language: "en",
  voiceGender: "female",
  voiceURI: null,
  speakReplies: true,
  voiceEngine: "cloud",
  cloudVoice: "Kore",
  autoLive: false,
};

/** Builds a runtime and a promise that settles when the given run ends. */
function makeRuntime() {
  const events: RuntimeEvent[] = [];
  const runtime = new AgentRuntime(
    (e) => events.push(e),
    () => SETTINGS,
    () => "test-key",
  );
  return { runtime, events };
}

/**
 * `send` is fire-and-forget by design, so tests wait for the agent to go
 * idle rather than for a fixed delay.
 */
async function settle(runtime: { isRunning: boolean }) {
  for (let i = 0; i < 200; i++) {
    await new Promise((r) => setTimeout(r, 1));
    if (!runtime.isRunning) return;
  }
  throw new Error("agent never went idle");
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "nexora-runtime-"));
  reply = "Done.";
  seenHistory = [];
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("AgentRuntime — the transcript", () => {
  it("records the user's turn and the agent's reply", async () => {
    const { runtime } = makeRuntime();
    runtime.send("Vera, find my invoices");
    await settle(runtime);

    const transcript = runtime.getTranscript();
    expect(transcript).toHaveLength(2);
    expect(transcript[0]).toMatchObject({ role: "user", text: "Vera, find my invoices" });
    expect(transcript[1]).toMatchObject({ role: "agent", agentId: "vera", text: "Done." });
  });

  it("gives the agent message the same id the UI streamed into", async () => {
    const { runtime, events } = makeRuntime();
    runtime.send("hello");
    await settle(runtime);

    const start = events.find((e) => e.type === "run:start");
    const agentMessage = runtime.getTranscript().find((m) => m.role === "agent");
    // If these diverge, a restored transcript duplicates the last reply.
    expect(agentMessage?.id).toBe(start && "messageId" in start ? start.messageId : undefined);
  });
});

describe("AgentRuntime — surviving a restart", () => {
  it("a second runtime picks up the conversation from disk", async () => {
    const first = makeRuntime();
    first.runtime.send("remember this");
    await settle(first.runtime);
    saveNow();

    const second = makeRuntime();
    expect(second.runtime.getTranscript().map((m) => m.text)).toEqual([
      "remember this",
      "Done.",
    ]);
  });

  it("replays the agent's own history into the next model call", async () => {
    const first = makeRuntime();
    first.runtime.send("Vera, first thing");
    await settle(first.runtime);
    saveNow();

    const second = makeRuntime();
    second.runtime.send("Vera, second thing");
    await settle(second.runtime);

    // The provider should have been handed the earlier exchange, not just
    // the new prompt — otherwise the crew "remembers" only on screen.
    expect(seenHistory).toEqual([
      { role: "user", text: "Vera, first thing" },
      { role: "assistant", text: "Done." },
      { role: "user", text: "Vera, second thing" },
    ]);
  });

  it("keeps each agent's history separate across the restart", async () => {
    const first = makeRuntime();
    first.runtime.send("Kai, look at this code");
    await settle(first.runtime);
    first.runtime.send("Vera, find a file");
    await settle(first.runtime);
    saveNow();

    const second = makeRuntime();
    second.runtime.send("Kai, and now this");
    await settle(second.runtime);

    // Kai's thread only — Vera's exchange must not leak into it.
    expect(seenHistory).toEqual([
      { role: "user", text: "Kai, look at this code" },
      { role: "assistant", text: "Done." },
      { role: "user", text: "Kai, and now this" },
    ]);
  });
});

describe("AgentRuntime — clearing", () => {
  it("resetConversations wipes the transcript and the file behind it", async () => {
    const first = makeRuntime();
    first.runtime.send("something");
    await settle(first.runtime);
    saveNow();

    first.runtime.resetConversations();
    expect(first.runtime.getTranscript()).toEqual([]);

    const second = makeRuntime();
    expect(second.runtime.getTranscript()).toEqual([]);
  });

  it("a cleared session does not come back from a queued write", async () => {
    const { runtime } = makeRuntime();
    runtime.send("something");
    await settle(runtime);
    // No saveNow() — the debounced write is still pending here.
    runtime.resetConversations();
    saveNow();

    expect(makeRuntime().runtime.getTranscript()).toEqual([]);
  });
});
