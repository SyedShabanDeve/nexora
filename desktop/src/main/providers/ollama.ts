import {
  ProviderError,
  executeTool,
  type Provider,
  type RunOptions,
  type ToolCall,
  type Turn,
} from "./types";

/**
 * Fully local inference through Ollama. No key, no account, no network — the
 * literal version of the "runs on your metal" promise.
 *
 * Ollama's REST API is small enough that a dependency would cost more than it
 * saves, so this talks to it over plain fetch.
 */

type OllamaMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: { function: { name: string; arguments: Record<string, unknown> } }[];
};

/**
 * Small local models frequently ignore the tool-call channel and just write
 * the call into their reply as JSON — `{"name": "list_directory", ...}`.
 * Letting that reach the user is the single worst failure mode of local
 * inference, so text is gated from the first `{` onward: anything before it
 * streams normally, and the held tail is either recovered as a real tool call
 * or released as ordinary prose.
 */
class ToolCallGate {
  private held = "";
  private gating = false;

  /** Returns the portion of `delta` that is safe to show the user. */
  push(delta: string): string {
    if (this.gating) {
      this.held += delta;
      return "";
    }
    const brace = delta.indexOf("{");
    if (brace === -1) return delta;

    this.gating = true;
    this.held = delta.slice(brace);
    return delta.slice(0, brace);
  }

  /**
   * Ends the turn. Returns any tool call recovered from the held text, plus
   * text that turned out not to be a call and should still be displayed.
   */
  finish(index: number): { call?: ToolCall; text: string } {
    if (!this.gating) return { text: "" };
    const raw = this.held.trim();
    this.held = "";
    this.gating = false;

    const parsed = parseToolCall(raw, index);
    return parsed ? { call: parsed, text: "" } : { text: raw };
  }
}

/**
 * Accepts the several shapes local models use when they improvise a call.
 * Exported for tests — this is the piece that decides whether a local model
 * is usable at all, so it needs to stay correct.
 */
export function parseToolCall(raw: string, index: number): ToolCall | undefined {
  // Trim anything after the outermost object — models often add trailing prose.
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) return undefined;

  let value: unknown;
  try {
    value = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return undefined;
  }
  if (!value || typeof value !== "object") return undefined;

  const obj = value as Record<string, unknown>;
  // Some models nest it under "function" or "tool_call".
  const inner = (obj.function ?? obj.tool_call ?? obj) as Record<string, unknown>;
  const name = inner.name;
  if (typeof name !== "string") return undefined;

  const args = inner.parameters ?? inner.arguments ?? inner.input ?? {};
  return {
    id: `${name}-recovered-${index}`,
    name,
    input: (typeof args === "object" && args !== null ? args : {}) as Record<string, unknown>,
  };
}

function toMessages(system: string, history: Turn[]): OllamaMessage[] {
  const out: OllamaMessage[] = [{ role: "system", content: system }];

  for (const turn of history) {
    if (turn.role === "user") {
      out.push({ role: "user", content: turn.text });
    } else if (turn.role === "assistant") {
      out.push({
        role: "assistant",
        content: turn.text,
        tool_calls: turn.toolCalls?.map((call) => ({
          function: { name: call.name, arguments: call.input },
        })),
      });
    } else {
      out.push({ role: "tool", content: turn.result });
    }
  }

  return out;
}

export class OllamaProvider implements Provider {
  readonly id = "ollama" as const;

  constructor(private baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  /** Confirms the daemon is up and reports which models are pulled. */
  static async probe(baseUrl: string): Promise<{ ok: boolean; models: string[]; error?: string }> {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/tags`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return { ok: false, models: [], error: `Ollama replied ${res.status}.` };
      const body = (await res.json()) as { models?: { name: string }[] };
      return { ok: true, models: (body.models ?? []).map((m) => m.name) };
    } catch {
      return {
        ok: false,
        models: [],
        error: "Ollama isn't running. Install it from ollama.com, then run `ollama serve`.",
      };
    }
  }

  async run(options: RunOptions): Promise<void> {
    const { system, history, tools, model, signal, callbacks } = options;
    const maxIterations = options.maxIterations ?? 10;

    const toolDefs = tools.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      if (signal.aborted) throw new ProviderError("Stopped.");

      let text = "";
      const calls: ToolCall[] = [];
      const gate = new ToolCallGate();

      let res: Response;
      try {
        res = await fetch(`${this.baseUrl}/api/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            messages: toMessages(system, history),
            tools: toolDefs,
            stream: true,
          }),
          signal,
        });
      } catch (err) {
        throw translate(err);
      }

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        throw new ProviderError(
          res.status === 404
            ? `Model "${model}" isn't pulled. Run: ollama pull ${model}`
            : `Ollama error ${res.status}: ${detail.slice(0, 200)}`,
        );
      }

      // Ollama streams newline-delimited JSON objects.
      const reader = res.body?.getReader();
      if (!reader) throw new ProviderError("Ollama returned an empty response.");
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newline).trim();
          buffer = buffer.slice(newline + 1);
          if (!line) continue;

          let chunk: {
            message?: {
              content?: string;
              tool_calls?: { function?: { name?: string; arguments?: Record<string, unknown> } }[];
            };
            error?: string;
          };
          try {
            chunk = JSON.parse(line);
          } catch {
            continue; // partial line — the next read completes it
          }

          if (chunk.error) throw new ProviderError(`Ollama: ${chunk.error}`);

          const delta = chunk.message?.content;
          if (delta) {
            const safe = gate.push(delta);
            if (safe) {
              text += safe;
              callbacks.onText(safe);
            }
          }

          for (const call of chunk.message?.tool_calls ?? []) {
            if (!call.function?.name) continue;
            calls.push({
              id: `${call.function.name}-${iteration}-${calls.length}`,
              name: call.function.name,
              input: call.function.arguments ?? {},
            });
          }
        }
      }

      // Recover a call the model wrote as prose, or release the held text.
      const tail = gate.finish(iteration);
      if (tail.call) {
        calls.push(tail.call);
      } else if (tail.text) {
        text += tail.text;
        callbacks.onText(tail.text);
      }

      history.push({ role: "assistant", text, toolCalls: calls.length ? calls : undefined });

      if (calls.length === 0) return;

      const results = await Promise.all(
        calls.map((call) => executeTool(tools, call.name, call.input)),
      );
      calls.forEach((call, i) => {
        history.push({ role: "tool", callId: call.id, name: call.name, result: results[i] });
      });
    }

    callbacks.onText(
      "\n\n_Stopped after the maximum number of tool steps. Small local models sometimes loop — try a more capable model, or ask again more specifically._",
    );
  }
}

function translate(err: unknown): Error {
  const message = err instanceof Error ? err.message : String(err);
  if (/abort/i.test(message)) return new ProviderError("Stopped.");
  if (/ECONNREFUSED|fetch failed/i.test(message)) {
    return new ProviderError(
      "Couldn't reach Ollama. Make sure it's running — install from ollama.com, then `ollama serve`.",
    );
  }
  return new ProviderError(`Ollama error: ${message}`);
}
