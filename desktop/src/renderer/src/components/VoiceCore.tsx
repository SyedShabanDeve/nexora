import { useEffect, useRef } from "react";
import { Mic, MicOff, Loader2, TriangleAlert } from "lucide-react";
import type { Runtime } from "../useRuntime";
import type { Speech } from "../useSpeech";
import type { LiveVoice } from "../useLiveVoice";

/**
 * The system core: a particle sphere that reports what the machine is doing.
 * Canvas 2D with hand-projected points rather than WebGL — a few hundred dots
 * is nowhere near worth a second GL context alongside the rest of the UI, and
 * this runs fine on integrated graphics.
 */

const COUNT = 900;
const RADIUS = 0.9;

type Mode = "idle" | "listening" | "thinking" | "speaking";

type Point = {
  x: number;
  y: number;
  z: number;
  seed: number;
  /** Per-particle radius jitter — a perfect shell reads as a solid ball. */
  shell: number;
  /** 0–1 position along the mode's two-tone gradient. */
  tint: number;
};

function sphere(): Point[] {
  const points: Point[] = [];
  // Fibonacci distribution — even coverage without clumping at the poles.
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    points.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      seed: Math.random() * Math.PI * 2,
      // Scatter through a shell rather than sitting on one surface, so the
      // eye reads a cloud of dust instead of a lit sphere.
      shell: 0.72 + Math.random() * 0.28,
      tint: Math.random(),
    });
  }
  return points;
}

/**
 * Two tones per mode. Mixing across the cloud gives it the speckled look of
 * real particles — a single flat colour reads as a rendered ball.
 */
const PALETTE: Record<Mode, { a: [number, number, number]; b: [number, number, number] }> = {
  idle: { a: [96, 150, 185], b: [140, 205, 235] },
  listening: { a: [70, 220, 170], b: [180, 255, 225] },
  thinking: { a: [69, 200, 248], b: [235, 240, 160] },
  speaking: { a: [140, 125, 245], b: [215, 200, 255] },
};

function Orb({ mode, energy }: { mode: Mode; energy: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Latest values without re-subscribing the animation loop every render.
  const live = useRef({ mode, energy });
  live.current = { mode, energy };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const points = sphere();
    let raf = 0;
    let spin = 0;
    let smoothed = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const { mode: current, energy: target } = live.current;
      // Ease the energy so a spiky mic level doesn't make the orb jitter.
      smoothed += (target - smoothed) * Math.min(1, dt * 6);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.min(el.clientWidth, el.clientHeight);
      if (el.width !== size * dpr) {
        el.width = size * dpr;
        el.height = size * dpr;
      }

      const speed = current === "thinking" ? 0.5 : current === "idle" ? 0.11 : 0.26;
      spin += dt * speed;

      const cx = el.width / 2;
      const cy = el.height / 2;
      const scale = (size * dpr) / 2;
      const tone = PALETTE[current];

      ctx.clearRect(0, 0, el.width, el.height);

      // A faint wash only — a bright core turns the cloud into a solid ball
      // with a halo, which is the look this is deliberately avoiding.
      const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale);
      const lift = 0.03 + smoothed * 0.09;
      wash.addColorStop(0, `rgba(${tone.a.join(",")},${lift})`);
      wash.addColorStop(1, `rgba(${tone.a.join(",")},0)`);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, el.width, el.height);

      const cos = Math.cos(spin);
      const sin = Math.sin(spin);
      // A fixed tilt so the cloud has a visible axis rather than reading flat.
      const tiltC = Math.cos(0.34);
      const tiltS = Math.sin(0.34);
      const wobble = 0.05 + smoothed * 0.22;

      // Additive blending is what makes overlapping dust glow where it's
      // dense, which is most of the effect.
      ctx.globalCompositeOperation = "lighter";

      for (const point of points) {
        const pulse = point.shell * (1 + Math.sin(now / 620 + point.seed) * wobble);
        const px = point.x * RADIUS * pulse;
        const py = point.y * RADIUS * pulse;
        const pz = point.z * RADIUS * pulse;

        // Spin about Y, then tilt about X.
        const rx = px * cos - pz * sin;
        const zx = px * sin + pz * cos;
        const ry = py * tiltC - zx * tiltS;
        const rz = py * tiltS + zx * tiltC;

        const depth = (rz + 1.3) / 2.3;
        const sx = cx + rx * scale * 0.82;
        const sy = cy + ry * scale * 0.82;

        const radius = (0.35 + depth * 1.15) * dpr;
        const alpha = (0.06 + depth * depth * (0.34 + smoothed * 0.4)) * (0.55 + point.tint * 0.45);

        const mix = point.tint;
        const r = Math.round(tone.a[0] + (tone.b[0] - tone.a[0]) * mix);
        const g = Math.round(tone.a[1] + (tone.b[1] - tone.a[1]) * mix);
        const b = Math.round(tone.a[2] + (tone.b[2] - tone.a[2]) * mix);
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;

        // Sub-pixel dots are indistinguishable as squares and fill far
        // faster than arcs — only the near ones get a real circle.
        if (radius < 1.1) {
          ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvas} className="h-full w-full" />;
}

/* ------------------------------------------------------------------ */

export default function VoiceCore({
  runtime,
  speech,
  voice,
}: {
  runtime: Runtime;
  speech: Speech;
  voice: LiveVoice;
}) {
  const mode: Mode =
    voice.state === "listening"
      ? "listening"
      : runtime.busy || voice.state === "transcribing"
        ? "thinking"
        : speech.speaking
          ? "speaking"
          : "idle";

  const energy =
    mode === "listening"
      ? 0.25 + voice.level * 0.75
      : mode === "thinking"
        ? 0.75
        : mode === "speaking"
          ? 0.55
          : 0.12;

  const label =
    voice.state === "transcribing"
      ? "TRANSCRIBING"
      : runtime.busy
        ? "SYSTEM ACTIVE"
        : speech.speaking
          ? "SPEAKING"
          : voice.state === "listening"
            ? "LISTENING"
            : voice.live
              ? "LIVE"
              : "STANDBY";

  const canTerminate = runtime.busy || voice.live || speech.speaking;

  const terminate = () => {
    voice.stop();
    speech.stop();
    runtime.cancel();
  };

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl bg-[#080d16] px-3 py-3">
      <div className="grid-floor pointer-events-none absolute inset-0 opacity-40" />

      <span
        className="relative font-mono text-[0.52rem] tracking-[0.22em]"
        style={{
          color:
            mode === "listening"
              ? "#5df2c0"
              : mode === "speaking"
                ? "#c0b6ff"
                : mode === "thinking"
                  ? "#7fe9ff"
                  : "#4d5568",
        }}
      >
        {label}
      </span>

      <div className="relative min-h-0 w-full flex-1">
        <Orb mode={mode} energy={energy} />
      </div>

      {voice.error && (
        <p className="relative flex max-w-full items-start gap-1 px-1 text-[0.62rem] leading-snug text-amber-glow">
          <TriangleAlert className="mt-px h-3 w-3 shrink-0" />
          <span className="line-clamp-2">{voice.error}</span>
        </p>
      )}

      <div className="relative flex items-center gap-2">
        {/* One switch, not a hold-to-talk button: on means the channel is
            open until you close it, the way a call works. */}
        <button
          onClick={voice.toggle}
          title={
            voice.live
              ? "Live — click to hang up"
              : "Go live: talk any time, it answers out loud"
          }
          className="flex h-10 w-10 items-center justify-center rounded-full transition-all"
          style={{
            background: voice.live
              ? "#5df2c0"
              : "linear-gradient(135deg,#16bfe4,#7c66f5)",
            color: "#05060a",
            boxShadow: voice.live
              ? `0 0 ${12 + voice.level * 26}px ${2 + voice.level * 8}px rgba(93,242,192,0.55)`
              : "none",
          }}
        >
          {voice.state === "transcribing" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : voice.live ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>

        <button
          onClick={terminate}
          disabled={!canTerminate}
          title="Stop everything"
          className="rounded-full border px-3 py-1.5 font-mono text-[0.55rem] tracking-[0.16em] transition-colors disabled:opacity-25"
          style={{
            borderColor: canTerminate ? "rgba(255,107,107,0.5)" : "rgba(255,255,255,0.1)",
            color: canTerminate ? "#ff8b8b" : "#4d5568",
          }}
        >
          TERMINATE
        </button>
      </div>
    </div>
  );
}
