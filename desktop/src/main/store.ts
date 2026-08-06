import { app } from "electron";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AgentId, ChatMessage } from "../shared/types";
import type { Turn } from "./providers";

/**
 * Conversation memory that survives a restart.
 *
 * Two things are kept, because they answer different questions:
 *   histories  — what each agent remembers, replayed into the next model call
 *   transcript — what the user sees, restored into the chat panel
 *
 * They are stored together so a crash can't leave the UI showing a
 * conversation the agents have no memory of.
 */

export type Session = {
  version: 1;
  savedAt: number;
  histories: Record<AgentId, Turn[]>;
  transcript: ChatMessage[];
};

const AGENT_IDS: AgentId[] = ["aria", "kai", "vera", "orion"];

/** Bounded so a long-running install can't grow an unbounded file. */
const MAX_TURNS_PER_AGENT = 120;
const MAX_TRANSCRIPT = 300;

const emptyHistories = (): Record<AgentId, Turn[]> => ({
  aria: [],
  kai: [],
  vera: [],
  orion: [],
});

const file = () => join(app.getPath("userData"), "session.json");

export function loadSession(): Session {
  try {
    const raw = JSON.parse(readFileSync(file(), "utf8")) as Partial<Session>;
    if (raw.version !== 1) throw new Error("unknown session version");
    return {
      version: 1,
      savedAt: raw.savedAt ?? 0,
      histories: { ...emptyHistories(), ...(raw.histories ?? {}) },
      transcript: Array.isArray(raw.transcript) ? raw.transcript : [],
    };
  } catch {
    // A missing or corrupt file is not an error worth surfacing — the user
    // simply starts fresh, which is what they'd do anyway.
    return { version: 1, savedAt: 0, histories: emptyHistories(), transcript: [] };
  }
}

let timer: NodeJS.Timeout | null = null;
let queued: Session | null = null;

/**
 * Writes through a temp file and renames, so a crash mid-write leaves the
 * previous session intact rather than a truncated one.
 */
function flush() {
  timer = null;
  const session = queued;
  queued = null;
  if (!session) return;

  try {
    const dir = app.getPath("userData");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const target = file();
    const temp = `${target}.tmp`;
    writeFileSync(temp, JSON.stringify(session), "utf8");
    renameSync(temp, target);
  } catch {
    /* disk full or locked — losing history is not worth crashing over */
  }
}

/** Debounced: a burst of tool calls shouldn't mean a burst of disk writes. */
export function saveSession(
  histories: Record<AgentId, Turn[]>,
  transcript: ChatMessage[],
) {
  const trimmed = emptyHistories();
  for (const id of AGENT_IDS) {
    trimmed[id] = (histories[id] ?? []).slice(-MAX_TURNS_PER_AGENT);
  }

  queued = {
    version: 1,
    savedAt: Date.now(),
    histories: trimmed,
    transcript: transcript.slice(-MAX_TRANSCRIPT),
  };

  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 800);
}

/** Persists immediately — used on quit, where a debounce would lose the tail. */
export function saveNow() {
  if (timer) clearTimeout(timer);
  flush();
}

export function clearSession() {
  queued = null;
  if (timer) clearTimeout(timer);
  timer = null;
  try {
    rmSync(file(), { force: true });
  } catch {
    /* already gone */
  }
}
