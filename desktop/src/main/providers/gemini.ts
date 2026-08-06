import { GoogleGenAI, type Content, type FunctionDeclaration, type Part } from "@google/genai";
import {
  ProviderError,
  executeTool,
  type Provider,
  type RunOptions,
  type ToolCall,
  type Turn,
} from "./types";

/**
 * Gemini's free tier is the reason this adapter exists: an API key from
 * aistudio.google.com costs nothing and needs no card, which matters a great
 * deal in markets where international cards are hard to get.
 *
 * Unlike the Anthropic SDK there is no built-in tool runner, so the agent loop
 * is written out here: call → collect functionCalls → execute → feed back.
 */

/** Gemini rejects JSON Schema keywords it doesn't know, so strip to the basics. */
function toGeminiSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "additionalProperties" || key === "$schema") continue;
    if (key === "properties" && value && typeof value === "object") {
      const props: Record<string, unknown> = {};
      for (const [name, prop] of Object.entries(value as Record<string, unknown>)) {
        props[name] = toGeminiSchema(prop as Record<string, unknown>);
      }
      clean[key] = props;
      continue;
    }
    // Gemini expects uppercase primitive type names.
    if (key === "type" && typeof value === "string") {
      clean[key] = value.toUpperCase();
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

function toContents(history: Turn[]): Content[] {
  const out: Content[] = [];

  for (const turn of history) {
    if (turn.role === "user") {
      out.push({ role: "user", parts: [{ text: turn.text }] });
      continue;
    }

    if (turn.role === "assistant") {
      const parts: Part[] = [];
      if (turn.text) parts.push({ text: turn.text });
      for (const call of turn.toolCalls ?? []) {
        parts.push({ functionCall: { name: call.name, args: call.input } });
      }
      if (parts.length > 0) out.push({ role: "model", parts });
      continue;
    }

    // Function responses go back as a user turn; merge consecutive ones.
    const part: Part = {
      functionResponse: { name: turn.name, response: { result: turn.result } },
    };
    const last = out[out.length - 1];
    if (last?.role === "user" && last.parts?.[0]?.functionResponse) {
      last.parts.push(part);
    } else {
      out.push({ role: "user", parts: [part] });
    }
  }

  return out;
}

export class GeminiProvider implements Provider {
  readonly id = "gemini" as const;
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async run(options: RunOptions): Promise<void> {
    const { system, history, tools, model, signal, callbacks } = options;
    const maxIterations = options.maxIterations ?? 12;

    const declarations: FunctionDeclaration[] = tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: toGeminiSchema(tool.parameters) as FunctionDeclaration["parameters"],
    }));

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      if (signal.aborted) throw new ProviderError("Stopped.");

      let text = "";
      const calls: ToolCall[] = [];

      try {
        const stream = await this.client.models.generateContentStream({
          model,
          contents: toContents(history),
          config: {
            systemInstruction: system,
            tools: declarations.length > 0 ? [{ functionDeclarations: declarations }] : undefined,
            abortSignal: signal,
          },
        });

        for await (const chunk of stream) {
          for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
            if (part.text) {
              text += part.text;
              callbacks.onText(part.text);
            }
            if (part.functionCall?.name) {
              calls.push({
                // Gemini has no call id, so synthesise one for our history.
                id: `${part.functionCall.name}-${iteration}-${calls.length}`,
                name: part.functionCall.name,
                input: (part.functionCall.args ?? {}) as Record<string, unknown>,
              });
            }
          }
        }
      } catch (err) {
        throw translate(err);
      }

      history.push({ role: "assistant", text, toolCalls: calls.length ? calls : undefined });

      if (calls.length === 0) return;

      // Tools are independent reads, so run them together.
      const results = await Promise.all(
        calls.map((call) => executeTool(tools, call.name, call.input)),
      );
      calls.forEach((call, i) => {
        history.push({
          role: "tool",
          callId: call.id,
          name: call.name,
          result: results[i],
        });
      });
    }

    callbacks.onText(
      "\n\n_Stopped after the maximum number of tool steps. Ask me to continue if you'd like more._",
    );
  }
}

function translate(err: unknown): Error {
  const message = err instanceof Error ? err.message : String(err);

  if (/API[_ ]?key|api-key|invalid.*key|API_KEY_INVALID/i.test(message)) {
    return new ProviderError(
      "That Gemini key was rejected. Get one free at aistudio.google.com — no card needed.",
    );
  }
  if (/quota|RESOURCE_EXHAUSTED|429/i.test(message)) {
    return new ProviderError(
      "Gemini's free-tier quota is used up for now. Wait a few minutes, or switch provider.",
      true,
    );
  }
  if (/not found|NOT_FOUND|404/i.test(message)) {
    return new ProviderError("That Gemini model wasn't found. Pick another model in Settings.");
  }
  if (/abort/i.test(message)) return new ProviderError("Stopped.");
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(message)) {
    return new ProviderError("Couldn't reach Google. Check your internet connection.", true);
  }
  return new ProviderError(`Gemini error: ${message}`);
}
