import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The session file is the only thing standing between a restart and losing
 * every conversation, so the cases that matter are the ugly ones: a corrupt
 * file, a file from a future version, and a crash part-way through a write.
 */

let dir = "";

vi.mock("electron", () => ({
  app: { getPath: () => dir },
}));

const { clearSession, loadSession, saveNow, saveSession } = await import("./store");

const file = () => join(dir, "session.json");

const message = (id: string) => ({
  id,
  role: "user" as const,
  text: id,
  createdAt: 1,
});

const histories = (turns: number) => ({
  aria: Array.from({ length: turns }, (_, i) => ({ role: "user" as const, text: `t${i}` })),
  kai: [],
  vera: [],
  orion: [],
});

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "nexora-store-"));
});

afterEach(() => {
  clearSession();
  rmSync(dir, { recursive: true, force: true });
  vi.useRealTimers();
});

describe("loadSession — starting from nothing", () => {
  it("returns an empty session when no file exists", () => {
    const session = loadSession();
    expect(session.transcript).toEqual([]);
    expect(session.histories).toEqual({ aria: [], kai: [], vera: [], orion: [] });
  });

  it("recovers from a corrupt file rather than throwing", () => {
    writeFileSync(file(), "{ this is not json", "utf8");
    expect(() => loadSession()).not.toThrow();
    expect(loadSession().transcript).toEqual([]);
  });

  it("ignores a file written by a future version", () => {
    writeFileSync(file(), JSON.stringify({ version: 99, transcript: [message("a")] }), "utf8");
    expect(loadSession().transcript).toEqual([]);
  });

  it("fills in agents missing from an older file", () => {
    writeFileSync(
      file(),
      JSON.stringify({ version: 1, savedAt: 1, histories: { aria: [] }, transcript: [] }),
      "utf8",
    );
    expect(loadSession().histories.orion).toEqual([]);
  });

  it("tolerates a transcript that isn't an array", () => {
    writeFileSync(file(), JSON.stringify({ version: 1, transcript: "nope" }), "utf8");
    expect(loadSession().transcript).toEqual([]);
  });
});

describe("saveSession — round trip", () => {
  it("writes what it was given and reads it back", () => {
    saveSession(histories(2), [message("a"), message("b")]);
    saveNow();

    const session = loadSession();
    expect(session.transcript.map((m) => m.id)).toEqual(["a", "b"]);
    expect(session.histories.aria).toHaveLength(2);
  });

  it("debounces — nothing hits disk until the timer fires", () => {
    vi.useFakeTimers();
    saveSession(histories(1), [message("a")]);
    expect(() => readFileSync(file(), "utf8")).toThrow();

    vi.advanceTimersByTime(800);
    expect(loadSession().transcript).toHaveLength(1);
  });

  it("collapses a burst of saves into one write", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 20; i++) saveSession(histories(1), [message(`m${i}`)]);
    vi.advanceTimersByTime(800);

    // Only the last state survives, which is the point of the debounce.
    expect(loadSession().transcript.map((m) => m.id)).toEqual(["m19"]);
  });

  it("leaves no temp file behind", () => {
    saveSession(histories(1), [message("a")]);
    saveNow();
    expect(() => readFileSync(`${file()}.tmp`, "utf8")).toThrow();
  });
});

describe("saveSession — bounded growth", () => {
  it("keeps only the most recent turns per agent", () => {
    saveSession(histories(500), []);
    saveNow();

    const kept = loadSession().histories.aria;
    expect(kept).toHaveLength(120);
    // The tail is what matters — recent context, not the opening exchange.
    expect(kept[kept.length - 1]).toMatchObject({ text: "t499" });
  });

  it("caps the transcript too", () => {
    const long = Array.from({ length: 900 }, (_, i) => message(`m${i}`));
    saveSession(histories(0), long);
    saveNow();

    const kept = loadSession().transcript;
    expect(kept).toHaveLength(300);
    expect(kept[kept.length - 1].id).toBe("m899");
  });
});

describe("clearSession", () => {
  it("removes the file", () => {
    saveSession(histories(1), [message("a")]);
    saveNow();
    clearSession();
    expect(loadSession().transcript).toEqual([]);
  });

  it("cancels a pending write, so a cleared session cannot come back", () => {
    vi.useFakeTimers();
    saveSession(histories(1), [message("a")]);
    clearSession();
    vi.advanceTimersByTime(2000);

    expect(loadSession().transcript).toEqual([]);
  });

  it("does not throw when there is nothing to remove", () => {
    expect(() => clearSession()).not.toThrow();
  });
});
