import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import type { ProviderId } from "../../shared/types";

/**
 * Checks a key by using it, rather than by guessing at its shape.
 *
 * Prefix validation looks helpful and isn't: providers change key formats
 * without notice — Google AI Studio issues keys starting `AIza` and `AQ.`
 * both — so a hardcoded prefix eventually locks out people holding perfectly
 * good credentials. A models-list call costs nothing, no tokens, and answers
 * the only question that matters: does this key work?
 */

export type VerifyResult = { ok: true } | { ok: false; error: string };

export async function verifyKey(
  provider: ProviderId,
  apiKey: string,
): Promise<VerifyResult> {
  try {
    if (provider === "anthropic") {
      const client = new Anthropic({ apiKey, maxRetries: 0 });
      await client.models.list({ limit: 1 });
      return { ok: true };
    }

    if (provider === "gemini") {
      const client = new GoogleGenAI({ apiKey });
      // Pull a single page; we only care that the call is authorised.
      const page = await client.models.list({ config: { pageSize: 1 } });
      // Touching the iterator forces the request to actually go out.
      await page.page;
      return { ok: true };
    }

    return { ok: true }; // Ollama needs no credential.
  } catch (err) {
    return { ok: false, error: describe(provider, err) };
  }
}

function describe(provider: ProviderId, err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return "Anthropic rejected that key. Check you copied all of it.";
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return "That key is valid but has no model access. Check your Anthropic plan and credits.";
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return "Couldn't reach the provider — check your internet connection and try again.";
  }

  const message = err instanceof Error ? err.message : String(err);

  if (/API[_ ]?key not valid|API_KEY_INVALID|invalid.*api.?key|401|403|PERMISSION_DENIED|UNAUTHENTICATED/i.test(message)) {
    return provider === "gemini"
      ? "Google rejected that key. Make sure you copied the whole thing from aistudio.google.com/apikey."
      : "That key was rejected. Check you copied all of it.";
  }
  if (/quota|RESOURCE_EXHAUSTED|429/i.test(message)) {
    // The key authenticated — it's just out of quota, so it's worth keeping.
    return "";
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|network|ETIMEDOUT/i.test(message)) {
    return "Couldn't reach the provider — check your internet connection and try again.";
  }

  return `Couldn't verify that key: ${message}`;
}
