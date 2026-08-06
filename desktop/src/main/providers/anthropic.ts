import Anthropic from "@anthropic-ai/sdk";
import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import {
  ProviderError,
  type Provider,
  type RunOptions,
  type Turn,
} from "./types";

/** Rebuilds Anthropic's native message list from our neutral history. */
function toMessages(history: Turn[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = [];

  for (const turn of history) {
    if (turn.role === "user") {
      out.push({ role: "user", content: turn.text });
      continue;
    }

    if (turn.role === "assistant") {
      const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
      if (turn.text) blocks.push({ type: "text", text: turn.text });
      for (const call of turn.toolCalls ?? []) {
        blocks.push({
          type: "tool_use",
          id: call.id,
          name: call.name,
          input: call.input,
        });
      }
      if (blocks.length > 0) out.push({ role: "assistant", content: blocks });
      continue;
    }

    // Tool results must ride in a user turn, and consecutive results should
    // be merged into one so Claude keeps making parallel calls.
    const block: Anthropic.Beta.BetaToolResultBlockParam = {
      type: "tool_result",
      tool_use_id: turn.callId,
      content: turn.result,
    };
    const last = out[out.length - 1];
    if (last?.role === "user" && Array.isArray(last.content)) {
      last.content.push(block);
    } else {
      out.push({ role: "user", content: [block] });
    }
  }

  return out;
}

export class AnthropicProvider implements Provider {
  readonly id = "anthropic" as const;
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey, maxRetries: 2 });
  }

  async run(options: RunOptions): Promise<void> {
    const { system, history, tools, model, effort, signal, callbacks } = options;

    const runner = this.client.beta.messages.toolRunner(
      {
        model,
        max_tokens: 32000,
        system,
        // Summarized reasoning feeds the UI — with the default ("omitted")
        // the user would see a long silent pause before any text.
        thinking: { type: "adaptive", display: "summarized" },
        output_config: { effort },
        tools: tools.map((tool) =>
          betaTool({
            name: tool.name,
            description: tool.description,
            // Our ToolSpec carries plain JSON Schema. The SDK's schema type is
            // branded with a compile-time symbol that a structural object can
            // never satisfy, so the cast is required at this boundary — the
            // runtime shape is already exactly what the API expects.
            inputSchema: tool.parameters as never,
            run: (input) => tool.run(input as Record<string, unknown>),
          }),
        ),
        messages: toMessages(history),
        stream: true,
        max_iterations: options.maxIterations ?? 12,
      },
      { signal },
    );

    try {
      for await (const stream of runner) {
        for await (const event of stream) {
          if (event.type !== "content_block_delta") continue;
          if (event.delta.type === "text_delta") {
            callbacks.onText(event.delta.text);
          } else if (event.delta.type === "thinking_delta") {
            callbacks.onThinking?.(event.delta.thinking);
          }
        }

        const message = await stream.finalMessage();

        // A long server-tool turn can stop early; push it back to continue.
        if (message.stop_reason === "pause_turn") {
          runner.pushMessages({ role: "assistant", content: message.content });
          continue;
        }

        if (message.stop_reason === "refusal") {
          callbacks.onText(
            "\n\n_That request was declined by the model's safety policy._",
          );
        }
      }
    } catch (err) {
      throw translate(err);
    }

    // Fold the finished exchange back into the neutral history. The runner
    // owns the intermediate tool turns, so we only need the final answer.
    const final = await runner.done();
    const text = final.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    history.push({ role: "assistant", text });
  }
}

function translate(err: unknown): Error {
  if (err instanceof Anthropic.AuthenticationError) {
    return new ProviderError(
      "That Anthropic key was rejected. Check it in Settings — it should start with sk-ant-.",
    );
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return new ProviderError(
      "Your key doesn't have access to this model. Check your plan or pick another model.",
    );
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new ProviderError("Rate limited by Anthropic. Wait a moment and retry.", true);
  }
  if (err instanceof Anthropic.NotFoundError) {
    return new ProviderError("That model ID wasn't found. Pick another model in Settings.");
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return new ProviderError("Couldn't reach Anthropic. Check your internet connection.", true);
  }
  if (err instanceof Anthropic.APIError) {
    return new ProviderError(`Anthropic error (${err.status ?? "?"}): ${err.message}`);
  }
  return err instanceof Error ? err : new Error(String(err));
}
