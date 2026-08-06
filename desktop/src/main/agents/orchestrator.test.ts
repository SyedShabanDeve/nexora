import { describe, expect, it } from "vitest";
import { route } from "./orchestrator";

/**
 * Routing is the first thing a user notices when it's wrong — asking about a
 * file and getting the code agent feels broken even when the answer is fine.
 */

describe("route — an explicit name always wins", () => {
  it.each([
    ["Vera, find my invoices", "vera"],
    ["kai can you check this code", "kai"],
    ["ARIA what does this document say", "aria"],
    ["orion how much RAM is free", "orion"],
  ] as const)("%s → %s", (prompt, expected) => {
    expect(route(prompt)).toBe(expected);
  });

  it("beats the keyword score, even when the words point elsewhere", () => {
    // Loaded with file/folder cues that would otherwise route to Vera.
    expect(route("Kai, find the file in that folder and sort the directory")).toBe("kai");
  });

  it("only matches whole words, so 'karachi' is not Kai", () => {
    expect(route("summarise this report about karachi")).not.toBe("kai");
  });
});

describe("route — pinning overrides everything", () => {
  it("uses the pinned agent regardless of the text", () => {
    expect(route("find my files", "orion")).toBe("orion");
    expect(route("Vera, do this", "kai")).toBe("kai");
  });
});

describe("route — keyword scoring", () => {
  it.each([
    ["where is my invoice folder", "vera"],
    ["this function throws a stack trace", "kai"],
    ["how much cpu and memory is this pc using", "orion"],
    ["compare these two documents and summarise", "aria"],
  ] as const)("%s → %s", (prompt, expected) => {
    expect(route(prompt)).toBe(expected);
  });

  it("handles Roman Urdu cues", () => {
    expect(route("meri file kahan hai")).toBe("vera");
    expect(route("ye document padho aur samjhao")).toBe("aria");
  });

  it("falls back to the generalist when nothing matches", () => {
    expect(route("hello")).toBe("aria");
    expect(route("")).toBe("aria");
  });
});
