import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AgentId,
  ChatMessage,
  Language,
  VoiceEngine,
  VoiceGender,
} from "@shared/types";

/**
 * Agent speech, over two engines.
 *
 * "system" is the Windows SAPI voice: instant, offline, free — but Windows
 * only ships voices for languages installed on the machine, so a default
 * install has English and nothing else. An English voice reading Urdu gives an
 * English accent however the text is written.
 *
 * "cloud" is Gemini speech: natively multilingual, so Urdu sounds like Urdu
 * with nothing to install. It costs a round trip and a slice of quota, so it
 * falls back to the system voice whenever it can't deliver.
 */

const FEMALE_NAMES = [
  "zira", "hazel", "susan", "linda", "heera", "kalpana", "swara", "uzma",
  "sonia", "aria", "jenny", "michelle", "ana", "clara", "natasha", "libby",
];
const MALE_NAMES = [
  "david", "mark", "george", "james", "ravi", "hemant", "madhur", "asad",
  "ryan", "guy", "christopher", "eric", "brian", "prabhat", "liam",
];

const LANG_TAGS: Record<Exclude<Language, "auto">, string[]> = {
  ur: ["ur", "hi"],
  en: ["en"],
};

export type VoiceOption = {
  uri: string;
  name: string;
  lang: string;
  gender: VoiceGender | "unknown";
};

function genderOf(name: string): VoiceGender | "unknown" {
  const lower = name.toLowerCase();
  if (FEMALE_NAMES.some((n) => lower.includes(n))) return "female";
  if (MALE_NAMES.some((n) => lower.includes(n))) return "male";
  return "unknown";
}

const RATE = 1.02;

export function useSpeech(opts: {
  language: Language;
  gender: VoiceGender;
  voiceURI: string | null;
  engine: VoiceEngine;
  cloudVoice: string;
  enabled: boolean;
}) {
  const { language, gender, voiceURI, engine, cloudVoice, enabled } = opts;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const spoken = useRef(new Set<string>());
  const audio = useRef<HTMLAudioElement | null>(null);
  /** Bumped on every stop so a late-arriving clip can't start playing. */
  const generation = useRef(0);

  useEffect(() => {
    const load = () =>
      setVoices(window.speechSynthesis.getVoices().filter((v) => v.localService));
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  const options = useMemo<VoiceOption[]>(
    () =>
      voices.map((v) => ({
        uri: v.voiceURI,
        name: v.name.replace(/^Microsoft\s+/i, "").replace(/\s+-\s+.*$/, ""),
        lang: v.lang,
        gender: genderOf(v.name),
      })),
    [voices],
  );

  const forLanguage = useMemo(() => {
    if (voices.length === 0) return [];
    if (language === "auto") return voices;
    for (const tag of LANG_TAGS[language]) {
      const hit = voices.filter((v) => v.lang.toLowerCase().startsWith(tag));
      if (hit.length > 0) return hit;
    }
    return voices;
  }, [voices, language]);

  /** True when the chosen language has no system voice of its own. */
  const languageMissing = useMemo(() => {
    if (language === "auto" || voices.length === 0) return false;
    return !voices.some((v) =>
      LANG_TAGS[language].some((tag) => v.lang.toLowerCase().startsWith(tag)),
    );
  }, [voices, language]);

  const pickSystemVoice = useCallback(
    (agentId: AgentId | undefined): SpeechSynthesisVoice | null => {
      if (voices.length === 0) return null;
      if (voiceURI) {
        const exact = voices.find((v) => v.voiceURI === voiceURI);
        if (exact) return exact;
      }
      const pool = forLanguage.length > 0 ? forLanguage : voices;
      const matching = pool.filter((v) => genderOf(v.name) === gender);
      const usable = matching.length > 0 ? matching : pool;
      const order: AgentId[] = ["aria", "kai", "vera", "orion"];
      const index = agentId ? Math.max(0, order.indexOf(agentId)) : 0;
      return usable[index % usable.length] ?? usable[0];
    },
    [voices, forLanguage, gender, voiceURI],
  );

  const stop = useCallback(() => {
    generation.current += 1;
    window.speechSynthesis.cancel();
    if (audio.current) {
      audio.current.pause();
      audio.current.src = "";
      audio.current = null;
    }
    setSpeaking(false);
  }, []);

  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);

  const speakSystem = useCallback(
    (clean: string, agentId?: AgentId) => {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = pickSystemVoice(agentId);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      utterance.rate = RATE;
      utterance.pitch = agentId === "kai" || agentId === "orion" ? 0.94 : 1.05;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [pickSystemVoice],
  );

  const speak = useCallback(
    async (text: string, agentId?: AgentId) => {
      if (!enabled) return;
      const clean = strip(text);
      if (!clean) return;

      if (engine === "system") {
        speakSystem(clean, agentId);
        return;
      }

      const mine = ++generation.current;
      setSpeaking(true);
      const result = await window.nexora.synthesise(clean, cloudVoice);

      // Stopped, or superseded by a newer reply, while we were waiting.
      if (mine !== generation.current) return;

      if (!result.ok) {
        if (result.fallback) {
          setNotice(`${result.error} Using the Windows voice instead.`);
          speakSystem(clean, agentId);
        } else {
          setSpeaking(false);
        }
        return;
      }

      setNotice(null);
      const el = new Audio(`data:audio/wav;base64,${result.wavBase64}`);
      audio.current = el;
      el.onended = () => setSpeaking(false);
      el.onerror = () => setSpeaking(false);
      try {
        await el.play();
      } catch {
        setSpeaking(false);
      }
    },
    [enabled, engine, cloudVoice, speakSystem],
  );

  /** Reads a sample so a voice can be judged before it's committed to. */
  const preview = useCallback(
    (uri: string) => {
      const voice = voices.find((v) => v.voiceURI === uri);
      if (!voice) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        language === "ur" ? "Assalam o alaikum, main aapki crew ka hissa hoon." : "Hello. I'm part of your crew.",
      );
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = RATE;
      window.speechSynthesis.speak(utterance);
    },
    [voices, language],
  );

  /** Same, for a cloud voice — the only way to judge one is to hear it. */
  const previewCloud = useCallback(
    async (voiceName: string) => {
      stop();
      const sample =
        language === "ur"
          ? "Assalam o alaikum. Main Nexora hoon, aapki crew ka hissa."
          : "Hello. I'm Nexora — part of your crew.";
      const mine = ++generation.current;
      setSpeaking(true);
      const result = await window.nexora.synthesise(sample, voiceName);
      if (mine !== generation.current) return;
      if (!result.ok) {
        setNotice(result.error);
        setSpeaking(false);
        return;
      }
      const el = new Audio(`data:audio/wav;base64,${result.wavBase64}`);
      audio.current = el;
      el.onended = () => setSpeaking(false);
      el.onerror = () => setSpeaking(false);
      void el.play().catch(() => setSpeaking(false));
    },
    [language, stop],
  );

  const announce = useCallback(
    (messages: ChatMessage[]) => {
      if (!enabled) return;
      for (const msg of messages) {
        if (msg.role !== "agent" || msg.streaming || !msg.text.trim()) continue;
        if (spoken.current.has(msg.id)) continue;
        spoken.current.add(msg.id);
        void speak(msg.text, msg.agentId);
      }
    },
    [enabled, speak],
  );

  const reset = useCallback(() => {
    spoken.current.clear();
    stop();
  }, [stop]);

  return {
    speaking,
    notice,
    speak,
    stop,
    preview,
    previewCloud,
    announce,
    reset,
    options,
    languageMissing,
    hasVoices: voices.length > 0,
  };
}

export type Speech = ReturnType<typeof useSpeech>;

/** Strips markdown and code so the voice reads prose, not punctuation. */
function strip(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " code block. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, "$1")
    .replace(/^\s*[-•]\s+/gm, ", ")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1400);
}
