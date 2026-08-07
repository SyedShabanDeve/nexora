import { useCallback, useEffect, useRef, useState } from "react";
import { blobToWavBase64, pickRecorderMimeType } from "@/lib/audio";
import { forSpeech, synthesise, transcribe } from "@/lib/voice";
import { readKey } from "@/lib/storage";

/**
 * Hands-free voice.
 *
 * The loop: listen → notice you stopped → transcribe → send → speak the reply
 * → listen again. Speaking while it is talking cuts it off, the way it would
 * with a person. There is no push-to-talk because holding a button while
 * thinking is the thing that makes voice assistants feel like a walkie-talkie.
 *
 * Silence detection is an RMS threshold on an AnalyserNode rather than a
 * proper VAD model: it is a few lines, runs at no cost, and on a phone held
 * near the face it is right often enough.
 */

export type VoiceState = "off" | "listening" | "hearing" | "thinking" | "speaking";

/** How long a quiet stretch has to run before we call the turn finished. */
const SILENCE_MS = 1100;
/** Below this RMS counts as silence. Set by ear against phone mic noise. */
const SILENCE_LEVEL = 0.012;
/** Ignore blips — a cough shouldn't open a turn. */
const SPEECH_MS = 220;
/** Stop a runaway recording rather than uploading a five-minute file. */
const MAX_TURN_MS = 30_000;

type Options = {
  enabled: boolean;
  speakReplies: boolean;
  handsFree: boolean;
  voice: string;
  /** Returns the agent's reply text, or null if the turn failed. */
  onUtterance: (text: string) => Promise<string | null | undefined>;
  onError: (message: string) => void;
};

export function useVoice({
  enabled,
  speakReplies,
  handsFree,
  voice,
  onUtterance,
  onError,
}: Options) {
  const [state, setState] = useState<VoiceState>("off");
  /** 0–1, drives the orb. */
  const [level, setLevel] = useState(0);

  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const context = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const raf = useRef<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const chunks = useRef<Blob[]>([]);

  /** Read inside the animation frame, so the loop sees fresh values. */
  const live = useRef({ enabled, speakReplies, handsFree, voice });
  live.current = { enabled, speakReplies, handsFree, voice };

  const stateRef = useRef<VoiceState>("off");
  const setPhase = useCallback((next: VoiceState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /* ---------------- teardown ---------------- */

  const stopMeter = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  const releaseMic = useCallback(() => {
    stopMeter();
    try {
      recorder.current?.state !== "inactive" && recorder.current?.stop();
    } catch {
      /* already stopped */
    }
    recorder.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void context.current?.close();
    context.current = null;
    analyser.current = null;
    setLevel(0);
  }, [stopMeter]);

  const stopSpeaking = useCallback(() => {
    if (audio.current) {
      audio.current.pause();
      URL.revokeObjectURL(audio.current.src);
      audio.current = null;
    }
  }, []);

  /* ---------------- one turn ---------------- */

  const listenOnce = useCallback(async (): Promise<Blob | null> => {
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      onError(
        "Microphone permission was denied. Allow it in Android settings → Apps → Nexora → Permissions.",
      );
      return null;
    }

    stream.current = media;
    const ctx = new AudioContext();
    context.current = ctx;
    const node = ctx.createAnalyser();
    node.fftSize = 1024;
    ctx.createMediaStreamSource(media).connect(node);
    analyser.current = node;

    const mimeType = pickRecorderMimeType();
    const rec = new MediaRecorder(media, mimeType ? { mimeType } : undefined);
    recorder.current = rec;
    chunks.current = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);

    return new Promise<Blob | null>((resolve) => {
      const samples = new Uint8Array(node.frequencyBinCount);
      let spokeAt = 0;
      let quietSince = 0;
      let heardAnything = false;
      const startedAt = performance.now();
      let settled = false;

      const finish = (blob: Blob | null) => {
        if (settled) return;
        settled = true;
        stopMeter();
        resolve(blob);
      };

      rec.onstop = () => {
        const type = chunks.current[0]?.type || mimeType || "audio/webm";
        finish(heardAnything ? new Blob(chunks.current, { type }) : null);
      };

      const tick = () => {
        raf.current = requestAnimationFrame(tick);
        if (!analyser.current) return;

        analyser.current.getByteTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i++) {
          const v = (samples[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / samples.length);
        setLevel(Math.min(1, rms * 8));

        const now = performance.now();

        if (rms > SILENCE_LEVEL) {
          if (spokeAt === 0) spokeAt = now;
          quietSince = 0;
          if (!heardAnything && now - spokeAt > SPEECH_MS) {
            heardAnything = true;
            setPhase("hearing");
          }
        } else if (heardAnything) {
          if (quietSince === 0) quietSince = now;
          if (now - quietSince > SILENCE_MS) {
            try {
              rec.stop();
            } catch {
              finish(null);
            }
            return;
          }
        } else {
          spokeAt = 0;
        }

        if (now - startedAt > MAX_TURN_MS) {
          try {
            rec.stop();
          } catch {
            finish(null);
          }
        }

        // The user turned it off mid-listen.
        if (!live.current.enabled) {
          try {
            rec.stop();
          } catch {
            finish(null);
          }
        }
      };

      rec.start(250);
      setPhase("listening");
      raf.current = requestAnimationFrame(tick);
    });
  }, [onError, setPhase, stopMeter]);

  const speak = useCallback(
    async (text: string) => {
      const clean = forSpeech(text);
      if (!clean) return;

      const key = await readKey("gemini");
      const result = await synthesise(key, clean, live.current.voice);
      if (!result.ok) {
        // Silence with no explanation reads as a crash. Say it once and
        // carry on in text — the conversation is still usable.
        onError(result.error);
        return;
      }

      await new Promise<void>((resolve) => {
        const el = new Audio(result.url);
        audio.current = el;
        const done = () => {
          URL.revokeObjectURL(result.url);
          if (audio.current === el) audio.current = null;
          resolve();
        };
        el.onended = done;
        el.onerror = done;
        setPhase("speaking");
        void el.play().catch(done);
      });
    },
    [onError, setPhase],
  );

  /* ---------------- the loop ---------------- */

  const running = useRef(false);

  const runLoop = useCallback(async () => {
    if (running.current) return;
    running.current = true;

    try {
      do {
        const blob = await listenOnce();
        releaseMic();
        if (!live.current.enabled) break;
        if (!blob) {
          // Heard nothing at all — go round again rather than bailing out,
          // so a pause in thought doesn't end the conversation.
          continue;
        }

        setPhase("thinking");
        const wav = await blobToWavBase64(blob);
        const key = await readKey("gemini");
        const heard = await transcribe(key, wav);

        if (!heard.ok) {
          onError(heard.error);
          if (!live.current.handsFree) break;
          continue;
        }

        const reply = await onUtterance(heard.text);
        if (!live.current.enabled) break;

        if (reply && live.current.speakReplies) await speak(reply);
      } while (live.current.enabled && live.current.handsFree);
    } finally {
      running.current = false;
      releaseMic();
      setPhase("off");
    }
  }, [listenOnce, onError, onUtterance, releaseMic, setPhase, speak]);

  useEffect(() => {
    if (enabled) {
      void runLoop();
    } else {
      stopSpeaking();
      releaseMic();
      setPhase("off");
    }
    // runLoop is stable enough for this; re-running on every render would
    // restart the microphone constantly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      releaseMic();
    };
  }, [releaseMic, stopSpeaking]);

  /** Cuts a reply short — used when the user taps the orb while it talks. */
  const interrupt = useCallback(() => {
    stopSpeaking();
  }, [stopSpeaking]);

  return { state, level, interrupt, speak };
}
