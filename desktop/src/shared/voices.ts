import type { VoiceGender } from "./types";

/**
 * Gemini's prebuilt speech voices, grouped by the timbre they present as.
 * Shared so the settings list and the main-process default agree — the
 * synthesis call takes these ids verbatim.
 */
export const TTS_VOICES: Record<VoiceGender, { id: string; label: string }[]> = {
  female: [
    { id: "Kore", label: "Kore — warm, steady" },
    { id: "Aoede", label: "Aoede — bright" },
    { id: "Leda", label: "Leda — youthful" },
    { id: "Zephyr", label: "Zephyr — light" },
  ],
  male: [
    { id: "Charon", label: "Charon — calm, low" },
    { id: "Puck", label: "Puck — lively" },
    { id: "Fenrir", label: "Fenrir — firm" },
    { id: "Orus", label: "Orus — even" },
  ],
};

export const DEFAULT_TTS_VOICE: Record<VoiceGender, string> = {
  female: "Kore",
  male: "Charon",
};
