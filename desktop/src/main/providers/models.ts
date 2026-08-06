import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import type { ProviderId } from "../../shared/types";
import { OllamaProvider } from "./ollama";

/**
 * Asks each provider what models the user can actually use.
 *
 * A hardcoded list is a guess with an expiry date: providers rename, retire
 * and gate models per account, so a static suggestion eventually points at
 * something that 404s. Every backend already exposes a listing endpoint —
 * using it means the picker can only ever offer real choices.
 */

export type ModelList = { ok: true; models: string[] } | { ok: false; error: string };

/** Chat-capable models only; embedding and vision-only entries just clutter. */
function usableGeminiModel(name: string, actions: string[] | undefined): boolean {
  if (name.includes("embedding") || name.includes("aqa")) return false;
  if (!actions || actions.length === 0) return true;
  return actions.includes("generateContent");
}

export async function listModels(
  provider: ProviderId,
  apiKey: string | null,
  ollamaUrl: string,
): Promise<ModelList> {
  try {
    if (provider === "ollama") {
      const probe = await OllamaProvider.probe(ollamaUrl);
      return probe.ok
        ? { ok: true, models: probe.models }
        : { ok: false, error: probe.error ?? "Ollama isn't running." };
    }

    if (!apiKey) return { ok: false, error: "Add an API key first." };

    if (provider === "anthropic") {
      const client = new Anthropic({ apiKey, maxRetries: 1 });
      const models: string[] = [];
      for await (const model of client.models.list({ limit: 50 })) {
        models.push(model.id);
      }
      return { ok: true, models };
    }

    const client = new GoogleGenAI({ apiKey });
    const models: string[] = [];
    for await (const model of await client.models.list({ config: { pageSize: 100 } })) {
      // Gemini returns fully-qualified names like "models/gemini-2.5-flash";
      // the generateContent call wants the bare id.
      const id = (model.name ?? "").replace(/^models\//, "");
      if (!id) continue;
      if (usableGeminiModel(id, model.supportedActions ?? undefined)) models.push(id);
    }
    // Newest first — the list comes back in an order nobody wants to read.
    models.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    return { ok: true, models };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/API[_ ]?key|401|403|PERMISSION_DENIED|UNAUTHENTICATED/i.test(message)) {
      return { ok: false, error: "That key was rejected — check it in settings." };
    }
    if (/fetch failed|ENOTFOUND|network|ETIMEDOUT/i.test(message)) {
      return { ok: false, error: "Couldn't reach the provider. Check your connection." };
    }
    return { ok: false, error: `Couldn't list models: ${message}` };
  }
}
