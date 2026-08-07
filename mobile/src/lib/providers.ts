/**
 * Model backends, spoken to directly from the device.
 *
 * No vendor SDKs. They are written for Node, pull in polyfills the WebView
 * does not need, and would roughly triple the APK's JavaScript for three
 * fetch calls. The wire formats are small enough to write out.
 *
 * There is no server in between. The phone talks to Google or Anthropic and
 * nobody else, which is the whole privacy story: we never see the key, the
 * prompt, or the reply.
 */

export type ProviderId = "gemini" | "anthropic" | "ollama";

export type Turn = { role: "user" | "assistant"; text: string };

export type StreamOptions = {
  system: string;
  history: Turn[];
  model: string;
  signal: AbortSignal;
  onText: (delta: string) => void;
};

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderError";
  }
}

export type Provider = {
  id: ProviderId;
  run(options: StreamOptions): Promise<void>;
};

/* ------------------------------------------------------------------ */
/* Shared plumbing                                                     */
/* ------------------------------------------------------------------ */

/**
 * Both cloud providers stream Server-Sent Events. This yields one `data:`
 * payload at a time, holding partial lines until the next chunk completes
 * them — a naive split on "\n" loses tokens whenever a chunk boundary lands
 * mid-line, which on a phone network is often.
 */
async function* sseLines(res: Response): AsyncGenerator<string> {
  const reader = res.body?.getReader();
  if (!reader) throw new ProviderError("The server sent an empty response.");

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
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
}

/** Turns a failed response into something worth showing a user. */
async function describeFailure(res: Response, provider: string): Promise<never> {
  const body = await res.text().catch(() => "");
  let detail = body.slice(0, 300);
  try {
    const parsed = JSON.parse(body);
    detail = parsed?.error?.message ?? parsed?.error?.type ?? detail;
  } catch {
    /* not JSON — the raw text is the best we have */
  }

  if (res.status === 401 || res.status === 403) {
    throw new ProviderError(
      `${provider} rejected your API key. Check it in Settings, or paste a new one.`,
    );
  }
  if (res.status === 429) {
    throw new ProviderError(
      `${provider} is rate limiting you. Wait a minute and try again — the free tier has a per-minute cap.`,
    );
  }
  if (res.status === 404) {
    throw new ProviderError(`That ${provider} model doesn't exist. Pick another in Settings.`);
  }
  throw new ProviderError(`${provider} error ${res.status}: ${detail}`);
}

function translateNetwork(err: unknown): Error {
  if (err instanceof ProviderError) return err;
  const message = err instanceof Error ? err.message : String(err);
  if (/abort/i.test(message)) return new ProviderError("Stopped.");
  return new ProviderError(
    "Couldn't reach the model. Check your connection and try again.",
  );
}

/* ------------------------------------------------------------------ */
/* Gemini                                                              */
/* ------------------------------------------------------------------ */

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

class GeminiProvider implements Provider {
  readonly id = "gemini" as const;

  constructor(private apiKey: string) {}

  async run({ system, history, model, signal, onText }: StreamOptions) {
    let res: Response;
    try {
      res = await fetch(
        `${GEMINI_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": this.apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: history.map((turn) => ({
              // Gemini calls the assistant "model"; everything else matches.
              role: turn.role === "assistant" ? "model" : "user",
              parts: [{ text: turn.text }],
            })),
            generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
          }),
          signal,
        },
      );
    } catch (err) {
      throw translateNetwork(err);
    }

    if (!res.ok) await describeFailure(res, "Gemini");

    for await (const payload of sseLines(res)) {
      if (payload === "[DONE]") break;
      let chunk: {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        error?: { message?: string };
      };
      try {
        chunk = JSON.parse(payload);
      } catch {
        continue;
      }
      if (chunk.error?.message) throw new ProviderError(`Gemini: ${chunk.error.message}`);

      for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
        if (part.text) onText(part.text);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Anthropic                                                           */
/* ------------------------------------------------------------------ */

class AnthropicProvider implements Provider {
  readonly id = "anthropic" as const;

  constructor(private apiKey: string) {}

  async run({ system, history, model, signal, onText }: StreamOptions) {
    let res: Response;
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
          // Without this the API refuses browser-origin requests outright.
          // The key lives on the user's own device and is sent only to
          // Anthropic, which is the situation this header exists for.
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          system,
          messages: history.map((turn) => ({ role: turn.role, content: turn.text })),
          stream: true,
        }),
        signal,
      });
    } catch (err) {
      throw translateNetwork(err);
    }

    if (!res.ok) await describeFailure(res, "Claude");

    for await (const payload of sseLines(res)) {
      let event: {
        type?: string;
        delta?: { text?: string };
        error?: { message?: string };
      };
      try {
        event = JSON.parse(payload);
      } catch {
        continue;
      }

      if (event.type === "error") {
        throw new ProviderError(`Claude: ${event.error?.message ?? "unknown error"}`);
      }
      if (event.type === "content_block_delta" && event.delta?.text) {
        onText(event.delta.text);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Ollama on the local network                                         */
/* ------------------------------------------------------------------ */

/**
 * Points at an Ollama instance running on the user's own PC, reached over
 * Wi-Fi. Not "local" in the sense of running on the phone — no phone runs a
 * 7B model comfortably — but it costs nothing, needs no key, and the data
 * never leaves the house.
 */
class OllamaProvider implements Provider {
  readonly id = "ollama" as const;

  constructor(private baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  static async probe(baseUrl: string): Promise<{ ok: boolean; models: string[]; error?: string }> {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return { ok: false, models: [], error: `Ollama replied ${res.status}.` };
      const body = (await res.json()) as { models?: { name: string }[] };
      return { ok: true, models: (body.models ?? []).map((m) => m.name) };
    } catch {
      return {
        ok: false,
        models: [],
        error:
          "Couldn't reach that address. Check the phone and PC are on the same Wi-Fi, and that Ollama is started with OLLAMA_HOST=0.0.0.0 so it accepts connections from other devices.",
      };
    }
  }

  async run({ system, history, model, signal, onText }: StreamOptions) {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: system },
            ...history.map((turn) => ({ role: turn.role, content: turn.text })),
          ],
          stream: true,
        }),
        signal,
      });
    } catch (err) {
      if (err instanceof Error && /abort/i.test(err.message)) {
        throw new ProviderError("Stopped.");
      }
      throw new ProviderError(
        "Couldn't reach Ollama. Check the address in Settings, and that the phone is on the same Wi-Fi as the PC.",
      );
    }

    if (!res.ok) await describeFailure(res, "Ollama");

    // Ollama streams newline-delimited JSON rather than SSE.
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

        try {
          const chunk = JSON.parse(line) as {
            message?: { content?: string };
            error?: string;
          };
          if (chunk.error) throw new ProviderError(`Ollama: ${chunk.error}`);
          if (chunk.message?.content) onText(chunk.message.content);
        } catch (err) {
          if (err instanceof ProviderError) throw err;
          // Partial line — the next read completes it.
        }
      }
    }
  }
}

export { OllamaProvider };

export function createProvider(
  id: ProviderId,
  credentials: { apiKey?: string | null; ollamaUrl: string },
): Provider {
  switch (id) {
    case "gemini":
      if (!credentials.apiKey) throw new ProviderError("No Gemini API key saved yet.");
      return new GeminiProvider(credentials.apiKey);
    case "anthropic":
      if (!credentials.apiKey) throw new ProviderError("No Claude API key saved yet.");
      return new AnthropicProvider(credentials.apiKey);
    case "ollama":
      return new OllamaProvider(credentials.ollamaUrl);
  }
}

/**
 * Confirms a key works by using it, never by checking its shape. Key formats
 * change without notice — a prefix check eventually locks out a valid key,
 * which has already happened once on the desktop side.
 */
export async function verifyKey(
  id: ProviderId,
  key: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (id === "gemini") {
      const res = await fetch(`${GEMINI_BASE}/models`, {
        headers: { "x-goog-api-key": key },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) return { ok: true };
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { ok: false, error: "Google didn't accept that key. Check you copied all of it." };
      }
      return { ok: false, error: `Google replied ${res.status}.` };
    }

    if (id === "anthropic") {
      const res = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) return { ok: true };
      if (res.status === 401 || res.status === 403) {
        return { ok: false, error: "Anthropic didn't accept that key. Check you copied all of it." };
      }
      return { ok: false, error: `Anthropic replied ${res.status}.` };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn't reach the provider. Check your connection." };
  }
}

/** Asks the provider what models it has, rather than trusting a hardcoded list. */
export async function listModels(
  id: ProviderId,
  key: string | null,
  ollamaUrl: string,
): Promise<{ ok: true; models: string[] } | { ok: false; error: string }> {
  try {
    if (id === "gemini") {
      if (!key) return { ok: false, error: "Save a key first." };
      const res = await fetch(`${GEMINI_BASE}/models?pageSize=200`, {
        headers: { "x-goog-api-key": key },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return { ok: false, error: `Google replied ${res.status}.` };
      const body = (await res.json()) as {
        models?: { name?: string; supportedGenerationMethods?: string[] }[];
      };
      const models = (body.models ?? [])
        .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m) => (m.name ?? "").replace(/^models\//, ""))
        .filter(Boolean);
      return { ok: true, models };
    }

    if (id === "anthropic") {
      if (!key) return { ok: false, error: "Save a key first." };
      const res = await fetch("https://api.anthropic.com/v1/models?limit=100", {
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return { ok: false, error: `Anthropic replied ${res.status}.` };
      const body = (await res.json()) as { data?: { id?: string }[] };
      return { ok: true, models: (body.data ?? []).map((m) => m.id ?? "").filter(Boolean) };
    }

    const probe = await OllamaProvider.probe(ollamaUrl);
    return probe.ok
      ? { ok: true, models: probe.models }
      : { ok: false, error: probe.error ?? "Ollama unreachable." };
  } catch {
    return { ok: false, error: "Couldn't reach the provider." };
  }
}
