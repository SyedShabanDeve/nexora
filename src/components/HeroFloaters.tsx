import { useEffect } from "react";
import { m, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { AudioLines, Check, Cpu, FolderSync } from "lucide-react";

type Panel = {
  id: string;
  /** Placement inside the hero, as Tailwind position classes. */
  pos: string;
  /** How far it travels with the pointer — higher reads as nearer. */
  depth: number;
  /** Perspective depth in px; pairs with `depth` to sell the layering. */
  z: number;
  drift: number;
  node: React.ReactNode;
};

function Shell({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent: string;
}) {
  return (
    <div
      className="glass hairline flex items-center gap-2.5 rounded-xl px-3 py-2.5 whitespace-nowrap"
      style={{ boxShadow: `0 24px 60px -22px ${accent}80, 0 0 0 1px rgba(255,255,255,0.05)` }}
    >
      {children}
    </div>
  );
}

const PANELS: Panel[] = [
  {
    id: "aria",
    pos: "left-[4%] top-[27%] xl:left-[9%]",
    depth: 34,
    z: 120,
    drift: 0,
    node: (
      <Shell accent="#45d9f8">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ice-400 font-display text-[0.62rem] font-bold text-void">
          AR
        </span>
        <span className="flex flex-col">
          <span className="font-mono text-[0.56rem] tracking-[0.18em] text-ice-400">
            ARIA · RESEARCH
          </span>
          <span className="text-[0.72rem] text-ink-dim">Comparing 6 sources</span>
        </span>
      </Shell>
    ),
  },
  {
    id: "voice",
    pos: "right-[4%] top-[21%] xl:right-[8%]",
    depth: 52,
    z: 180,
    drift: 1.4,
    node: (
      <Shell accent="#7c66f5">
        <AudioLines className="h-3.5 w-3.5 text-vio-300" />
        <span className="font-mono text-[0.6rem] tracking-[0.16em] text-ink-dim">
          LISTENING
        </span>
        <span className="flex items-end gap-[2px]">
          {[0, 1, 2, 3, 4].map((i) => (
            <m.span
              key={i}
              className="w-[2px] rounded-full bg-vio-300"
              animate={{ height: [4, 13, 6, 11, 4] }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.12,
              }}
            />
          ))}
        </span>
      </Shell>
    ),
  },
  {
    id: "task",
    pos: "left-[6%] bottom-[19%] xl:left-[12%]",
    depth: 44,
    z: 150,
    drift: 2.6,
    node: (
      <Shell accent="#5df2c0">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20">
          <Check className="h-3 w-3 text-emerald-300" strokeWidth={3} />
        </span>
        <span className="flex flex-col">
          <span className="text-[0.72rem] text-ink">312 files renamed</span>
          <span className="font-mono text-[0.55rem] tracking-[0.14em] text-faint">
            VERA · 31s
          </span>
        </span>
      </Shell>
    ),
  },
  {
    id: "core",
    pos: "right-[5%] bottom-[24%] xl:right-[11%]",
    depth: 26,
    z: 90,
    drift: 3.8,
    node: (
      <Shell accent="#ffc46b">
        <Cpu className="h-3.5 w-3.5 text-amber-glow" />
        <span className="flex flex-col">
          <span className="font-mono text-[0.55rem] tracking-[0.16em] text-faint">
            CORE
          </span>
          <span className="font-display text-[0.82rem] font-bold text-ink">
            98.4%
          </span>
        </span>
      </Shell>
    ),
  },
  {
    id: "sync",
    pos: "left-[42%] top-[13%] hidden 2xl:block",
    depth: 18,
    z: 60,
    drift: 1.9,
    node: (
      <Shell accent="#45d9f8">
        <FolderSync className="h-3.5 w-3.5 text-ice-300" />
        <span className="font-mono text-[0.58rem] tracking-[0.14em] text-ink-dim">
          LOCAL DISK · SYNCED
        </span>
      </Shell>
    ),
  },
];

function Floater({
  panel,
  mx,
  my,
}: {
  panel: Panel;
  mx: MotionValue<number>;
  my: MotionValue<number>;
}) {
  const x = useTransform(mx, (v) => v * panel.depth);
  const y = useTransform(my, (v) => v * panel.depth * 0.6);
  // Nearer panels counter-rotate more, which is what makes them read as
  // sitting in front of the page rather than printed on it.
  const rotateY = useTransform(mx, [-0.5, 0.5], [panel.depth * 0.22, -panel.depth * 0.22]);
  const rotateX = useTransform(my, [-0.5, 0.5], [-panel.depth * 0.14, panel.depth * 0.14]);

  return (
    <m.div
      className={`absolute ${panel.pos}`}
      style={{ x, y, rotateX, rotateY, z: panel.z, transformStyle: "preserve-3d" }}
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 1.25 + panel.drift * 0.08 }}
    >
      <m.div
        animate={{ y: [0, -11, 0] }}
        transition={{
          duration: 6 + panel.drift,
          repeat: Infinity,
          ease: "easeInOut",
          delay: panel.drift,
        }}
      >
        {panel.node}
      </m.div>
    </m.div>
  );
}

/**
 * Glass readouts hovering in front of the hero at staggered depths. They are
 * decorative and never interactive, so the whole layer stays click-through.
 */
export default function HeroFloaters() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18, mass: 0.8 });
  const sy = useSpring(my, { stiffness: 60, damping: 18, mass: 0.8 });

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, my]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-20 hidden lg:block"
      style={{ perspective: 1200, transformStyle: "preserve-3d" }}
    >
      {PANELS.map((p) => (
        <Floater key={p.id} panel={p} mx={sx} my={sy} />
      ))}
    </div>
  );
}
