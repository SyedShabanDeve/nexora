import { describe, expect, it } from "vitest";
import { route } from "./router";

/**
 * Routing is the first thing a user notices when it's wrong: asking Vera to
 * remember something and getting the code agent feels broken even when the
 * answer is fine.
 */

describe("route — an explicit name always wins", () => {
  it.each([
    ["Vera, remember my flight is on the 12th", "vera"],
    ["kai why does this crash", "kai"],
    ["ARIA what does this mean", "aria"],
    ["orion how do i set this up", "orion"],
  ] as const)("%s → %s", (prompt, expected) => {
    expect(route(prompt)).toBe(expected);
  });

  it("beats the keyword score even when the words point elsewhere", () => {
    // Loaded with cues that would otherwise score for Kai.
    expect(route("Vera, remember this error in my code")).toBe("vera");
  });

  it("only matches whole words, so 'karachi' is not Kai", () => {
    expect(route("tell me about karachi")).not.toBe("kai");
  });

  it("does not fire on a name inside a longer word", () => {
    expect(route("what is an aria in opera")).toBe("aria");
    expect(route("explain the word variance")).not.toBe("vera");
  });
});

describe("route — pinning overrides everything", () => {
  it("uses the pinned agent regardless of the text", () => {
    expect(route("fix my code", "vera")).toBe("vera");
    expect(route("Vera, do this", "kai")).toBe("kai");
  });
});

describe("route — keyword scoring", () => {
  it.each([
    ["this python function throws a TypeError", "kai"],
    ["remember that my passport expires in June", "vera"],
    ["how do i set up ollama on my pc", "orion"],
    ["summarise this article for me", "aria"],
  ] as const)("%s → %s", (prompt, expected) => {
    expect(route(prompt)).toBe(expected);
  });

  it("handles Roman Urdu cues", () => {
    expect(route("ye message samjhao")).toBe("aria");
    expect(route("yaad rakhna meri meeting hai")).toBe("vera");
  });

  it("falls back to the generalist when nothing matches", () => {
    expect(route("hello")).toBe("aria");
    expect(route("")).toBe("aria");
  });
});
