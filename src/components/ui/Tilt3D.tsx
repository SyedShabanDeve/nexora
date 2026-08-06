import { useRef, type MouseEvent } from "react";
import { m, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Gives a subtree real perspective: the surface leans away from the cursor
 * while children lifted with translateZ stand off it.
 *
 * Anything that should appear to float must sit inside a preserve-3d chain,
 * so never put `overflow-hidden` on this element or its 3D children —
 * overflow forces the browser to flatten the whole subtree.
 */
export default function Tilt3D({
  children,
  className,
  max = 8,
  baseX = 0,
  perspective = 1400,
  lift = 0,
}: {
  children: React.ReactNode;
  className?: string;
  /** Peak rotation in degrees at the far edge. */
  max?: number;
  /** Resting X rotation — a constant lean, like a board on a table. */
  baseX?: number;
  perspective?: number;
  /** Raises the whole surface toward the viewer on hover. */
  lift?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const hovered = useMotionValue(0);

  const spring = { stiffness: 180, damping: 24, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);
  const sz = useSpring(hovered, spring);

  const rotateX = useTransform(sy, [-0.5, 0.5], [baseX + max, baseX - max]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-max, max]);
  const translateZ = useTransform(sz, [0, 1], [0, lift]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
    hovered.set(1);
  };

  const reset = () => {
    px.set(0);
    py.set(0);
    hovered.set(0);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ perspective }}
      className={cn("relative", className)}
    >
      <m.div
        style={{
          rotateX,
          rotateY,
          z: translateZ,
          transformStyle: "preserve-3d",
        }}
        className="h-full w-full"
      >
        {children}
      </m.div>
    </div>
  );
}

/** Lifts its child off the tilted surface toward the viewer. */
export function Layer({
  z,
  children,
  className,
}: {
  z: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      style={{ transform: `translateZ(${z}px)`, transformStyle: "preserve-3d" }}
      className={className}
    >
      {children}
    </div>
  );
}
