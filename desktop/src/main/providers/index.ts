import type { Provider, ProviderId } from "./types";
import { AnthropicProvider } from "./anthropic";
import { GeminiProvider } from "./gemini";
import { OllamaProvider } from "./ollama";

export { OllamaProvider } from "./ollama";
export { verifyKey, type VerifyResult } from "./verify";
export { listModels } from "./models";
export * from "./types";

/**
 * Provider presentation data (labels, key URLs, model suggestions) lives in
 * `shared/providers.ts` — one definition the UI and this side both read.
 * Duplicating it here is how the two drift apart.
 */
export function createProvider(
  id: ProviderId,
  credentials: { apiKey?: string | null; ollamaUrl: string },
): Provider {
  switch (id) {
    case "anthropic":
      if (!credentials.apiKey) throw new Error("No Anthropic API key configured.");
      return new AnthropicProvider(credentials.apiKey);
    case "gemini":
      if (!credentials.apiKey) throw new Error("No Gemini API key configured.");
      return new GeminiProvider(credentials.apiKey);
    case "ollama":
      return new OllamaProvider(credentials.ollamaUrl);
  }
}
