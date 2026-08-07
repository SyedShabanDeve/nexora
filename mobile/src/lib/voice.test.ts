import { describe, expect, it } from "vitest";
import { forSpeech } from "./voice";

/**
 * Replies are written to be read, but half the time they're spoken. A voice
 * saying "asterisk asterisk important asterisk asterisk" is the fastest way
 * to make the feature feel broken.
 */

describe("forSpeech", () => {
  it("drops bold and italic markers but keeps the words", () => {
    expect(forSpeech("This is **important** and *this* too")).toBe(
      "This is important and this too",
    );
  });

  it("unwraps inline code", () => {
    expect(forSpeech("Run `npm install` first")).toBe("Run npm install first");
  });

  it("replaces a fenced block rather than reading it out", () => {
    const spoken = forSpeech("Try this:\n```js\nconst x = 1;\n```\nThen run it.");
    expect(spoken).not.toContain("const");
    expect(spoken).toContain("code omitted");
    expect(spoken).toContain("Then run it.");
  });

  it("strips heading marks", () => {
    expect(forSpeech("## Summary\nAll good")).toBe("Summary All good");
  });

  it("strips list bullets", () => {
    expect(forSpeech("- one\n- two")).toBe("one two");
  });

  it("keeps link text and drops the URL", () => {
    expect(forSpeech("See [the docs](https://example.com/a/b) for more")).toBe(
      "See the docs for more",
    );
  });

  it("collapses the whitespace that stripping leaves behind", () => {
    expect(forSpeech("a\n\n\nb   c")).toBe("a b c");
  });

  it("leaves ordinary prose untouched", () => {
    const plain = "Aapki file Documents folder mein hai.";
    expect(forSpeech(plain)).toBe(plain);
  });

  it("returns empty for text that was only formatting", () => {
    expect(forSpeech("   \n\n  ")).toBe("");
  });
});
