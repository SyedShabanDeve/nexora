import { useCallback, useEffect, useRef, useState } from "react";
import { blobToWavBase64 } from "./lib/wav";

export type LiveState = "off" | "listening" | "transcribing" | "holding";

/**
 * Live voice — an open channel rather than push-to-talk.
 *
 * Turn it on and it stays on: it listens, notices when you stop talking, sends
 * what you said, waits while the crew answers, then listens again. The loop
 * only ends when you turn it off.
 *
 * Two things make it feel like a call rather than a walkie-talkie: it never
 * records while an agent is speaking (otherwise it transcribes the reply and
 * talks to itself), and a loud enough noise while the agent speaks counts as
 * an interruption, cutting the reply short so you can take the floor.
 */

/** RMS below this is treated as silence. */
const SILENCE = 0.014;
/** End the take after this much quiet, once speech has been heard. */
const TRAILING_SILENCE_MS = 1100;
/** Give up on an empty take after this long and just keep listening. */
const NO_SPEECH_MS = 8000;
/** Never let one take run away. */
const MAX_TAKE_MS = 30_000;
/** Louder than this while the agent is speaking counts as barge-in. */
const BARGE_IN = 0.09;
/** Barge-in has to be sustained, or a cough ends every reply. */
const BARGE_IN_FRAMES = 6;

type Options = {
  onTranscript: (text: string) => void;
  /** True while an agent is working or speaking — we hold the mic then. */
  isBusy: () => boolean;
  /** Called when the user talks over the agent. */
  onBargeIn: () => void;
};

export function useLiveVoice({ onTranscript, isBusy, onBargeIn }: Options) {
  const [state, setState] = useState<LiveState>("off");
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const stream = useRef<MediaStream | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const frame = useRef<number | null>(null);
  const chunks = useRef<Blob[]>([]);

  /** Live flag the animation loop reads — state would be a frame behind. */
  const on = useRef(false);
  const takeStart = useRef(0);
  const lastLoud = useRef(0);
  const heardSpeech = useRef(false);
  const loudFrames = useRef(0);
  const recording = useRef(false);

  const latest = useRef({ onTranscript, isBusy, onBargeIn });
  latest.current = { onTranscript, isBusy, onBargeIn };

  const teardown = useCallback(() => {
    on.current = false;
    recording.current = false;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    try {
      if (recorder.current?.state === "recording") recorder.current.stop();
    } catch {
      /* already stopped */
    }
    recorder.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void audio.current?.close();
    audio.current = null;
    analyser.current = null;
    setLevel(0);
  }, []);

  useEffect(() => teardown, [teardown]);

  /** Starts a fresh take on the already-open mic stream. */
  const startTake = useCallback(() => {
    const media = stream.current;
    if (!media || recording.current || !on.current) return;

    chunks.current = [];
    const rec = new MediaRecorder(media);
    recorder.current = rec;
    recording.current = true;
    takeStart.current = performance.now();
    lastLoud.current = performance.now();
    heardSpeech.current = false;
    setState("listening");

    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.current.push(e.data);
    };

    rec.onstop = async () => {
      recording.current = false;
      const collected = chunks.current;
      chunks.current = [];

      // Nothing said, or we were switched off mid-take: just go round again.
      if (!heardSpeech.current || collected.length === 0) {
        if (on.current) setState("listening");
        return;
      }

      setState("transcribing");
      try {
        const wav = await blobToWavBase64(new Blob(collected, { type: rec.mimeType }));
        const result = await window.nexora.transcribe(wav);
        if (result.ok) {
          setError(null);
          latest.current.onTranscript(result.text);
          // Hold the mic until the crew is done answering.
          if (on.current) setState("holding");
        } else {
          setError(result.error);
          if (on.current) setState("listening");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        if (on.current) setState("listening");
      }
    };

    rec.start();
  }, []);

  const tick = useCallback(() => {
    if (!on.current) return;
    const node = analyser.current;
    if (!node) return;

    const samples = new Float32Array(node.fftSize);
    node.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const s of samples) sum += s * s;
    const rms = Math.sqrt(sum / samples.length);
    setLevel(Math.min(1, rms * 9));

    const busy = latest.current.isBusy();
    const now = performance.now();

    if (busy) {
      // Agent has the floor. Don't record it — but let the user cut in.
      if (recording.current) {
        try {
          recorder.current?.stop();
        } catch {
          /* ignore */
        }
      }
      if (rms > BARGE_IN) {
        loudFrames.current += 1;
        if (loudFrames.current >= BARGE_IN_FRAMES) {
          loudFrames.current = 0;
          latest.current.onBargeIn();
        }
      } else {
        loudFrames.current = 0;
      }
      if (state !== "transcribing") setState("holding");
    } else {
      loudFrames.current = 0;
      if (!recording.current) {
        startTake();
      } else {
        if (rms > SILENCE) {
          heardSpeech.current = true;
          lastLoud.current = now;
        }
        const quietFor = now - lastLoud.current;
        const elapsed = now - takeStart.current;
        const done =
          elapsed > MAX_TAKE_MS ||
          (heardSpeech.current && quietFor > TRAILING_SILENCE_MS) ||
          (!heardSpeech.current && elapsed > NO_SPEECH_MS);
        if (done) {
          try {
            recorder.current?.stop();
          } catch {
            /* ignore */
          }
        }
      }
    }

    frame.current = requestAnimationFrame(tick);
  }, [startTake, state]);

  const stop = useCallback(() => {
    teardown();
    setState("off");
  }, [teardown]);

  const start = useCallback(async () => {
    setError(null);
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setError("Microphone access was refused. Check Windows privacy settings.");
      return;
    }

    stream.current = media;
    const context = new AudioContext();
    audio.current = context;
    const node = context.createAnalyser();
    node.fftSize = 1024;
    context.createMediaStreamSource(media).connect(node);
    analyser.current = node;

    on.current = true;
    setState("listening");
    frame.current = requestAnimationFrame(tick);
  }, [tick]);

  const toggle = useCallback(() => {
    if (on.current) stop();
    else void start();
  }, [start, stop]);

  return { state, level, error, live: state !== "off", toggle, stop };
}

export type LiveVoice = ReturnType<typeof useLiveVoice>;
