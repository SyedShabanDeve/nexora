import { useEffect, useRef } from "react";
import type { VoiceState } from "@/hooks/useVoice";

/**
 * The orb. Same idea as the desktop core — a sphere of particles that
 * reacts to what the crew is doing — drawn on a 2D canvas rather than WebGL,
 * because a phone GPU running a shader behind a live microphone costs battery
 * for no visible gain at this size.
 */

const COUNT = 420;
const RADIUS = 0.78;

type Particle = { x: number; y: number; z: number };

/** Fibonacci sphere: even coverage without the clumping at the poles. */
function makeSphere(): Particle[] {
  const points: Particle[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return points;
}

const PALETTE: Record<VoiceState, { core: string; halo: string; spin: number }> = {
  off: { core: "120, 132, 158", halo: "90, 100, 125", spin: 0.06 },
  listening: { core: "69, 217, 248", halo: "22, 191, 228", spin: 0.16 },
  hearing: { core: "93, 242, 192", halo: "69, 217, 248", spin: 0.3 },
  thinking: { core: "156, 141, 255", halo: "124, 102, 245", spin: 0.55 },
  speaking: { core: "179, 242, 255", halo: "69, 217, 248", spin: 0.24 },
};

export default function VoiceOrb({
  state,
  level,
  size = 200,
}: {
  state: VoiceState;
  level: number;
  size?: number;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const particles = useRef<Particle[]>(makeSphere());
  // Read inside the draw loop so it never restarts on a state change.
  const live = useRef({ state, level });
  live.current = { state, level };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = size * dpr;
    el.height = size * dpr;
    ctx.scale(dpr, dpr);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mid = size / 2;
    const scale = size * 0.38;

    let angle = 0;
    let smoothed = 0;
    let frame = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { state: phase, level: raw } = live.current;
      const tone = PALETTE[phase];

      // Ease the level so the orb breathes rather than twitching.
      smoothed += (raw - smoothed) * 0.18;
      const pulse = 1 + smoothed * 0.22;

      if (!reduced) angle += tone.spin * 0.016;

      ctx.clearRect(0, 0, size, size);

      // Halo
      const glow = ctx.createRadialGradient(mid, mid, 0, mid, mid, size * 0.5);
      glow.addColorStop(0, `rgba(${tone.halo}, ${0.16 + smoothed * 0.2})`);
      glow.addColorStop(1, `rgba(${tone.halo}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      // Additive blending makes overlapping particles read as depth.
      ctx.globalCompositeOperation = "lighter";

      const sin = Math.sin(angle);
      const cos = Math.cos(angle);

      for (const p of particles.current) {
        // Spin about Y, then a fixed tilt so it never looks like a flat ring.
        const x = p.x * cos - p.z * sin;
        const z = p.x * sin + p.z * cos;
        const y = p.y * 0.94 + z * 0.12;

        // Far side dimmer and smaller — cheap depth without a z-buffer.
        const depth = (z + 1) / 2;
        const alpha = 0.16 + depth * 0.62;
        const dot = 0.6 + depth * 1.5;

        ctx.fillStyle = `rgba(${tone.core}, ${alpha})`;
        // fillRect rather than arc: sub-pixel dots, and far cheaper per frame.
        ctx.fillRect(
          mid + x * scale * RADIUS * pulse - dot / 2,
          mid + y * scale * RADIUS * pulse - dot / 2,
          dot,
          dot,
        );
      }

      ctx.globalCompositeOperation = "source-over";

      // Core
      const core = ctx.createRadialGradient(mid, mid, 0, mid, mid, size * 0.1 * pulse);
      core.addColorStop(0, `rgba(255, 255, 255, ${0.85 + smoothed * 0.15})`);
      core.addColorStop(0.5, `rgba(${tone.core}, 0.4)`);
      core.addColorStop(1, `rgba(${tone.core}, 0)`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(mid, mid, size * 0.1 * pulse, 0, Math.PI * 2);
      ctx.fill();
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [size]);

  return (
    <canvas
      ref={canvas}
      style={{ width: size, height: size }}
      aria-hidden
      className="pointer-events-none"
    />
  );
}
