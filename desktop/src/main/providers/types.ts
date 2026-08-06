/**
 * The provider-neutral layer.
 *
 * Every model backend speaks a different dialect — Anthropic has a tool runner
 * and thinking blocks, Gemini has functionCall parts, Ollama has its own chat
 * shape. Rather than let those differences leak into the agent runtime, each
 * backend implements this one interface and owns its own loop internally.
 *
 * The runtime above only knows: give me a system prompt, a history, some tools,
 * and call me back as text arrives.
 */

export type ProviderId = "anthropic" | "gemini" | "ollama";

/** A JSON Schema object describing a tool's input. */
export type JsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
};

export type ToolSpec = {
  name: string;
  description: string;
  parameters: JsonSchema;
  run: (input: Record<string, unknown>) => Promise<string>;
};

/* ------------------------------------------------------------------ */
/* Provider-neutral conversation history                               */
/* ------------------------------------------------------------------ */

export type ToolCall = {
  id: string;
  name: string;
  input: Record<string, unknown>;
};

export type Turn =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; toolCalls?: ToolCall[] }
  | { role: "tool"; callId: string; name: string; result: string };

/* ------------------------------------------------------------------ */

export type RunCallbacks = {
  /** A chunk of user-facing text. */
  onText: (delta: string) => void;
  /** A chunk of reasoning, where the backend exposes it. */
  onThinking?: (delta: string) => void;
};

export type RunOptions = {
  system: string;
  /** Prior turns. The provider appends its own turns to this array. */
  history: Turn[];
  tools: ToolSpec[];
  model: string;
  effort: "low" | "medium" | "high";
  signal: AbortSignal;
  callbacks: RunCallbacks;
  /** Hard ceiling on agent loop iterations, to stop runaway tool loops. */
  maxIterations?: number;
};

export interface Provider {
  readonly id: ProviderId;
  /**
   * Drives one full agent turn: model call → tool calls → model call → …
   * until the model stops asking for tools. Mutates `history` in place so the
   * caller keeps the thread.
   */
  run(options: RunOptions): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

export class ProviderError extends Error {
  constructor(
    message: string,
    /** True when retrying the same request might succeed. */
    readonly retryable = false,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/**
 * Runs a tool by name, converting any throw into a string the model can read
 * and recover from. A tool that crashes should never kill the agent turn.
 */
export async function executeTool(
  tools: ToolSpec[],
  name: string,
  input: Record<string, unknown>,
): Promise<string> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) {
    return `Error: no tool named "${name}" is available. Available tools: ${tools
      .map((t) => t.name)
      .join(", ")}.`;
  }
  try {
    return await tool.run(input ?? {});
  } catch (err) {
    return `Error: ${err instanceof Error ? err.message : String(err)}`;
  }
}
