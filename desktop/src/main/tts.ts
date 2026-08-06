import { GoogleGenAI } from "@google/genai";

/**
 * Cloud text-to-speech through Gemini.
 *
 * Windows only ships voices for the languages installed on the machine, and a
 * default Windows install has English and nothing else — an English voice
 * reading Urdu produces an English accent no matter how the text is written.
 * Gemini's speech models are natively multilingual, so the same key that runs
 * the chat also gives real Urdu pronunciation with no Windows changes.
 *
 * SAPI stays the fallback: it is free, instant and offline.
 */

export type TtsResult =
  | { ok: true; wavBase64: string }
  | { ok: false; error: string; fallback: boolean };


/** Cached so we only discover the speech model once per session. */
let cachedModel: string | null = null;

/**
 * Finds a speech model this key can actually use. Hardcoding an id is how you
 * end up 404-ing months later when the preview name changes.
 */
async function findTtsModel(client: GoogleGenAI): Promise<string | null> {
  if (cachedModel) return cachedModel;
  try {
    const candidates: string[] = [];
    for await (const model of await client.models.list({ config: { pageSize: 100 } })) {
      const id = (model.name ?? "").replace(/^models\//, "");
      if (id.includes("tts")) candidates.push(id);
    }
    if (candidates.length === 0) return null;
    // Prefer flash — speech is latency-sensitive and quality is comparable.
    cachedModel =
      candidates.find((c) => c.includes("flash") && !c.includes("live")) ??
      candidates.find((c) => !c.includes("live")) ??
      candidates[0];
    return cachedModel;
  } catch {
    return null;
  }
}

/** Gemini returns headerless PCM; browsers need a RIFF header to play it. */
function pcmToWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM header size
  header.writeUInt16LE(1, 20); // format: PCM
  header.writeUInt16LE(1, 22); // channels: mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export async function synthesise(
  apiKey: string | null,
  text: string,
  voice: string,
): Promise<TtsResult> {
  if (!apiKey) {
    return { ok: false, error: "No Gemini key for voice.", fallback: true };
  }
  const clean = text.trim();
  if (!clean) return { ok: false, error: "Nothing to say.", fallback: false };

  try {
    const client = new GoogleGenAI({ apiKey });
    const model = await findTtsModel(client);
    if (!model) {
      return {
        ok: false,
        error: "Your Gemini key has no speech model available.",
        fallback: true,
      };
    }

    const response = await client.models.generateContent({
      model,
      // Speech models take the text verbatim — no instructions, or they get
      // read out along with it.
      contents: [{ role: "user", parts: [{ text: clean.slice(0, 4000) }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
        },
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
    const data = part?.inlineData?.data;
    if (!data) {
      return { ok: false, error: "The speech model returned no audio.", fallback: true };
    }

    return { ok: true, wavBase64: pcmToWav(Buffer.from(data, "base64")).toString("base64") };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Quota and network failures should drop to the offline voice rather than
    // leaving the user in silence.
    if (/quota|RESOURCE_EXHAUSTED|429/i.test(message)) {
      return { ok: false, error: "Gemini speech quota is used up.", fallback: true };
    }
    if (/fetch failed|ENOTFOUND|network|ETIMEDOUT/i.test(message)) {
      return { ok: false, error: "Couldn't reach Google for speech.", fallback: true };
    }
    if (/API[_ ]?key|401|403|PERMISSION_DENIED/i.test(message)) {
      return { ok: false, error: "Gemini rejected the key for speech.", fallback: true };
    }
    return { ok: false, error: `Speech failed: ${message}`, fallback: true };
  }
}
