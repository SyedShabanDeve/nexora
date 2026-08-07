import { pcmBase64ToWavUrl } from "./audio";

/**
 * Speech in and out, both through Gemini.
 *
 * Android's WebView has `webkitSpeechRecognition`, but inside a Capacitor
 * shell it needs a Google client key the app does not have and silently never
 * returns a result. And the device's own TTS only speaks languages the user
 * has installed — a phone without an Urdu pack reads Urdu with an English
 * accent, which is the exact complaint that put cloud speech in the desktop
 * app. Gemini is natively multilingual, and the key the user already has for
 * chat covers both directions.
 */

const BASE = "https://generativelanguage.googleapis.com/v1beta";

const TRANSCRIBE_PROMPT = [
  "Transcribe this audio exactly as spoken. Output only the transcription —",
  "no preamble, no quotes, no commentary, no translation.",
  "The speaker may use English, Urdu, Hindi, or a mix; keep whichever they used,",
  "writing Urdu and Hindi in Roman script if that is how it sounds.",
  "If the audio contains no intelligible speech, output nothing at all.",
].join(" ");

export type TranscribeResult = { ok: true; text: string } | { ok: false; error: string };

export async function transcribe(
  apiKey: string | null,
  wavBase64: string,
): Promise<TranscribeResult> {
  if (!apiKey) {
    return {
      ok: false,
      error: "Voice needs a Gemini key. Add one in Settings — it's free and needs no card.",
    };
  }
  if (!wavBase64) return { ok: false, error: "Nothing was recorded." };

  try {
    const res = await fetch(`${BASE}/models/gemini-2.5-flash:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: "audio/wav", data: wavBase64 } },
              { text: TRANSCRIBE_PROMPT },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    });

    if (!res.ok) {
      if (res.status === 429) {
        return { ok: false, error: "Gemini quota is used up for now. Try again shortly." };
      }
      if (res.status === 401 || res.status === 403) {
        return { ok: false, error: "That Gemini key was rejected." };
      }
      return { ok: false, error: `Transcription failed (${res.status}).` };
    }

    const body = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = (body.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();

    if (!text) return { ok: false, error: "Didn't catch that — try again." };
    return { ok: true, text };
  } catch {
    return { ok: false, error: "Couldn't reach Google. Check your connection." };
  }
}

/* ------------------------------------------------------------------ */

export type SpeakResult = { ok: true; url: string } | { ok: false; error: string };

/** Cached so the speech model is only discovered once per launch. */
let cachedTtsModel: string | null = null;

/**
 * Finds a speech model this key can use. Hardcoding an id is how you end up
 * 404-ing months later when a preview name changes — that has already
 * happened once on the desktop side.
 */
async function findTtsModel(apiKey: string): Promise<string | null> {
  if (cachedTtsModel) return cachedTtsModel;
  try {
    const res = await fetch(`${BASE}/models?pageSize=200`, {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;

    const body = (await res.json()) as { models?: { name?: string }[] };
    const ids = (body.models ?? [])
      .map((m) => (m.name ?? "").replace(/^models\//, ""))
      .filter((id) => id.includes("tts"));
    if (ids.length === 0) return null;

    // Prefer flash: speech is latency-sensitive and the quality is comparable.
    cachedTtsModel =
      ids.find((id) => id.includes("flash") && !id.includes("live")) ??
      ids.find((id) => !id.includes("live")) ??
      ids[0];
    return cachedTtsModel;
  } catch {
    return null;
  }
}

export async function synthesise(
  apiKey: string | null,
  text: string,
  voice: string,
): Promise<SpeakResult> {
  if (!apiKey) return { ok: false, error: "No Gemini key for voice." };
  const clean = text.trim();
  if (!clean) return { ok: false, error: "Nothing to say." };

  try {
    const model = await findTtsModel(apiKey);
    if (!model) return { ok: false, error: "Your Gemini key has no speech model available." };

    const res = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        // Speech models read their input verbatim — any instruction here gets
        // spoken aloud along with the message.
        contents: [{ role: "user", parts: [{ text: clean.slice(0, 4000) }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
        },
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!res.ok) {
      if (res.status === 429) return { ok: false, error: "Gemini speech quota is used up." };
      return { ok: false, error: `Speech failed (${res.status}).` };
    }

    const body = (await res.json()) as {
      candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
    };
    const data = (body.candidates?.[0]?.content?.parts ?? []).find((p) => p.inlineData)
      ?.inlineData?.data;

    if (!data) return { ok: false, error: "The speech model returned no audio." };
    return { ok: true, url: pcmBase64ToWavUrl(data) };
  } catch {
    return { ok: false, error: "Couldn't reach Google for speech." };
  }
}

/**
 * Strips the things that sound wrong read aloud. Markdown is written for
 * eyes: a voice saying "asterisk asterisk important asterisk asterisk" is
 * worse than one that just says "important".
 */
export function forSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " — code omitted — ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
