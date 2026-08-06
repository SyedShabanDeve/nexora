import { describe, expect, it } from "vitest";
import { parseToolCall } from "./ollama";

/**
 * Small local models routinely ignore the tool-calling channel and write the
 * call into their reply as prose instead. This parser is what turns that
 * failure back into a working call — without it, Ollama is close to unusable.
 *
 * The first case below is the exact output that broke the app in testing.
 */

describe("parseToolCall — shapes local models actually produce", () => {
  it("recovers the plain name/parameters form", () => {
    const call = parseToolCall('{"name": "list_directory", "parameters": {"path": "/"}}', 0);
    expect(call).toMatchObject({ name: "list_directory", input: { path: "/" } });
  });

  it("accepts `arguments` instead of `parameters`", () => {
    const call = parseToolCall('{"name": "read_file", "arguments": {"path": "a.txt"}}', 0);
    expect(call).toMatchObject({ name: "read_file", input: { path: "a.txt" } });
  });

  it("accepts `input` as the argument key", () => {
    const call = parseToolCall('{"name": "read_file", "input": {"path": "a.txt"}}', 0);
    expect(call?.input).toEqual({ path: "a.txt" });
  });

  it("unwraps a nested `function` object", () => {
    const call = parseToolCall(
      '{"function": {"name": "glob_files", "arguments": {"pattern": "*.pdf"}}}',
      0,
    );
    expect(call).toMatchObject({ name: "glob_files", input: { pattern: "*.pdf" } });
  });

  it("unwraps a nested `tool_call` object", () => {
    const call = parseToolCall('{"tool_call": {"name": "system_info"}}', 0);
    expect(call?.name).toBe("system_info");
  });

  it("defaults to empty input when the model omits arguments", () => {
    expect(parseToolCall('{"name": "system_info"}', 0)?.input).toEqual({});
  });

  it("ignores prose wrapped around the object", () => {
    const raw =
      'Since I have tool calling, my response is:\n{"name": "list_directory", "parameters": {"path": "/"}}\nHope that helps!';
    expect(parseToolCall(raw, 0)?.name).toBe("list_directory");
  });

  it("survives pretty-printed JSON across several lines", () => {
    const raw = `{
      "name": "search_files",
      "parameters": {
        "query": "invoice",
        "path": "C:\\\\Users"
      }
    }`;
    expect(parseToolCall(raw, 0)).toMatchObject({
      name: "search_files",
      input: { query: "invoice", path: "C:\\Users" },
    });
  });
});

describe("parseToolCall — rejects things that are not calls", () => {
  it.each([
    ["plain prose", "I'll look at that folder for you."],
    ["empty string", ""],
    ["broken JSON", '{"name": "read_file", '],
    ["JSON with no name", '{"parameters": {"path": "/"}}'],
    ["a name that isn't a string", '{"name": 42}'],
    ["an array", "[1, 2, 3]"],
    ["a bare string", '"hello"'],
  ])("returns undefined for %s", (_label, raw) => {
    expect(parseToolCall(raw, 0)).toBeUndefined();
  });

  it("does not treat a code block about JSON as a call", () => {
    expect(parseToolCall("Here is what a call looks like, roughly.", 0)).toBeUndefined();
  });
});

describe("parseToolCall — ids", () => {
  it("makes the synthesised id unique per iteration", () => {
    const a = parseToolCall('{"name": "read_file"}', 0);
    const b = parseToolCall('{"name": "read_file"}', 1);
    expect(a?.id).not.toBe(b?.id);
  });
});
