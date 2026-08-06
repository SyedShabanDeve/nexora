import { GoogleGenAI } from "@google/genai";
import type { ProviderId } from "../shared/types";

/**
 * Speech-to-text.
 *
 * Electron's Chromium ships `webkitSpeechRecognition`, but it is a thin client
 * for a Google endpoint that needs an API key baked into the browser build —
 * Electron has none, so it silently never returns a result. Real transcription
 * therefore has to be done by us.
 *
 * Gemini takes audio directly and its free tier covers this comfortably, so a
 * key the user already has for chat doubles as their microphone.
 */

export type TranscribeResult = { ok: true; text: string } | { ok: false; error: string };

const PROMPT = [
  "Transcribe this audio exactly as spoken. Output only the transcription —",
  "no preamble, no quotes, no commentary, no translation.",
  "The speaker may use English, Urdu, Hindi, or a mix; keep whichever they used,",
  "writing Urdu and Hindi in Roman script if that is how it sounds.",
  "If the audio contains no intelligible speech, output nothing at all.",
].join(" ");

export async function transcribe(
  apiKey: string | null,
  wavBase64: string,
): Promise<TranscribeResult> {
  if (!apiKey) {
    return {
      ok: false,
      error:
        "Voice input needs a Gemini key. Add one in settings — it's free and needs no card.",
    };
  }
  if (!wavBase64) return { ok: false, error: "Nothing was recorded." };

  try {
    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
      // Flash is fast and cheap; transcription doesn't need a bigger model.
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "audio/wav", data: wavBase64 } },
            { text: PROMPT },
          ],
        },
      ],
    });

    const text = (response.text ?? "").trim();
    if (!text) return { ok: false, error: "Didn't catch that — try again." };
    return { ok: true, text };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/API[_ ]?key|API_KEY_INVALID/i.test(message)) {
      return { ok: false, error: "That Gemini key was rejected." };
    }
    if (/quota|RESOURCE_EXHAUSTED|429/i.test(message)) {
      return { ok: false, error: "Gemini quota is used up for now. Try again shortly." };
    }
    if (/fetch failed|ENOTFOUND|network/i.test(message)) {
      return { ok: false, error: "Couldn't reach Google. Check your connection." };
    }
    return { ok: false, error: `Transcription failed: ${message}` };
  }
}

/** Voice always routes through Gemini, whatever the chat provider is. */
export const VOICE_PROVIDER: ProviderId = "gemini";
