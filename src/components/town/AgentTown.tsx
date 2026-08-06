import { useState } from "react";
import { m } from "motion/react";
import { AGENTS, type Agent } from "@/lib/content";
import TownFloor, { W, H, SEATS, CORRIDOR } from "./TownFloor";
import Tilt3D from "@/components/ui/Tilt3D";
import { cn } from "@/lib/utils";

const px = (v: number, total: number) => `${(v / total) * 100}%`;

/**
 * Each agent loops: dwell at desk → corridor → core → dwell → back.
 * Positions are percentages so the route survives any container width.
 */
function route(id: string) {
  const s = SEATS[id];
  const x = (v: number) => px(v, W);
  const y = (v: number) => px(v, H);
  return {
    left: [x(s.x), x(s.x), x(s.x), x(CORRIDOR.xMid), x(CORRIDOR.xMid), x(CORRIDOR.xMid), x(CORRIDOR.xMid), x(s.x), x(s.x), x(s.x)],
    top: [y(s.y), y(s.y), y(s.lane), y(s.lane), y(s.approach), y(s.approach), y(s.lane), y(s.lane), y(s.y), y(s.y)],
    times: [0, 0.26, 0.3, 0.4, 0.44, 0.6, 0.64, 0.74, 0.78, 1],
  };
}

const TIMING: Record<string, { dur: number; delay: number }> = {
  aria: { dur: 21, delay: 0 },
  kai: { dur: 26, delay: 3.5 },
  vera: { dur: 24, delay: 8 },
  orion: { dur: 19, delay: 12 },
};

const SPIN: React.CSSProperties = {
  transformBox: "fill-box",
  transformOrigin: "center",
};

/* ------------------------------------------------------------------ */
/* Agents — HTML markers standing above the SVG floor                  */
/* ------------------------------------------------------------------ */

function AgentMarker({
  agent,
  active,
  onHover,
  showBubble,
  scale,
}: {
  agent: Agent;
  active: boolean;
  onHover: (id: string | null) => void;
  showBubble: boolean;
  scale: number;
}) {
  const r = route(agent.id);
  const t = TIMING[agent.id];
  const isTop = SEATS[agent.id].y < H / 2;

  // Heights in px above the board. The cast shadow stays on the floor at
  // z=0, which is what makes the marker read as genuinely lifted.
  const lift = 40 * scale;
  const bubbleLift = 92 * scale;

  return (
    <m.div
      className="pointer-events-none absolute"
      style={{ transformStyle: "preserve-3d" }}
      initial={{ left: r.left[0], top: r.top[0] }}
      animate={{ left: r.left, top: r.top }}
      transition={{
        duration: t.dur,
        times: r.times,
        repeat: Infinity,
        ease: "easeInOut",
        delay: t.delay,
      }}
    >
      {/* cast shadow on the floor */}
      <div
        className="absolute rounded-[50%] bg-black/70 blur-[6px]"
        style={{
          width: 30 * scale,
          height: 11 * scale,
          transform: "translate(-50%, -50%)",
        }}
      />

      {/* the riser: a faint beam from floor to marker */}
      <div
        className="absolute origin-bottom"
        style={{
          width: 1,
          height: lift,
          background: `linear-gradient(to top, transparent, ${agent.hue}66)`,
          transform: `translate(-50%, -100%) rotateX(-90deg) translateZ(${lift / 2}px)`,
        }}
      />

      {/* marker */}
      <div
        className="pointer-events-auto absolute cursor-pointer"
        style={{ transform: `translate(-50%, -50%) translateZ(${lift}px)` }}
        onMouseEnter={() => onHover(agent.id)}
        onMouseLeave={() => onHover(null)}
      >
        <span
          className="relative flex items-center justify-center rounded-full"
          style={{
            width: 26 * scale,
            height: 26 * scale,
            background: agent.hue,
            boxShadow: `0 0 ${20 * scale}px ${4 * scale}px ${agent.hue}70`,
          }}
        >
          <m.span
            className="absolute inset-0 rounded-full"
            style={{ border: `1.5px solid ${agent.hue}` }}
            animate={{ scale: [1, 2.3], opacity: [0.6, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeOut" }}
          />
          <span
            className="rounded-full bg-white"
            style={{ width: 8 * scale, height: 8 * scale }}
          />
        </span>

        <span
          className="absolute left-1/2 -translate-x-1/2 font-mono whitespace-nowrap"
          style={{
            top: isTop ? 30 * scale : undefined,
            bottom: isTop ? undefined : 30 * scale,
            fontSize: 9 * scale,
            letterSpacing: "0.14em",
            color: active ? "#eaf6ff" : "#93a1b8",
          }}
        >
          {agent.name.toUpperCase()}
        </span>
      </div>

      {/* task bubble, floating highest of all */}
      {showBubble && (
        <m.div
          className="absolute whitespace-nowrap"
          style={{
            transform: `translate(-50%, -50%) translateZ(${bubbleLift}px)`,
          }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{
            duration: 9,
            times: [0, 0.08, 0.78, 1],
            repeat: Infinity,
            repeatDelay: 4,
            delay: t.delay * 0.35,
          }}
        >
          <span
            className="block rounded-full px-2.5 py-1 font-mono"
            style={{
              fontSize: 9 * scale,
              background: "rgba(7,10,18,0.94)",
              border: `1px solid ${agent.hue}80`,
              color: "#dbe6f5",
              boxShadow: `0 ${14 * scale}px ${30 * scale}px -8px rgba(0,0,0,0.9)`,
            }}
          >
            {agent.status}
          </span>
        </m.div>
      )}
    </m.div>
  );
}

/* ------------------------------------------------------------------ */
/* The core, rendered in SVG on the floor plane                        */
/* ------------------------------------------------------------------ */

function SystemCore() {
  return (
    <g transform={`translate(${CORRIDOR.xMid}, 260)`}>
      <m.circle
        r={44}
        fill="none"
        stroke="#45d9f8"
        strokeWidth={1}
        strokeDasharray="4 9"
        style={SPIN}
        animate={{ rotate: 360 }}
        transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
        opacity={0.5}
      />
      <m.circle
        r={32}
        fill="none"
        stroke="#9c8dff"
        strokeWidth={1}
        strokeDasharray="2 6"
        style={SPIN}
        animate={{ rotate: -360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        opacity={0.55}
      />
      <m.g
        style={SPIN}
        animate={{ scale: [1, 1.07, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          d="M0 -20 17.3 -10 17.3 10 0 20 -17.3 10 -17.3 -10Z"
          fill="#0b1a26"
          stroke="#7fe9ff"
          strokeWidth={1.4}
        />
        <circle r={6} fill="#9fefff" />
      </m.g>
    </g>
  );
}

/* ------------------------------------------------------------------ */

export default function AgentTown({
  className,
  showBubbles = true,
  interactive = true,
  /** Resting lean of the board, in degrees. 0 renders it flat-on. */
  lean = 12,
  /** Scales marker + label sizes for the compact in-app version. */
  scale = 1,
}: {
  className?: string;
  showBubbles?: boolean;
  interactive?: boolean;
  lean?: number;
  scale?: number;
}) {
  const [active, setActive] = useState<string | null>(null);
  const activeAgent = AGENTS.find((a) => a.id === active) ?? null;

  return (
    <div className={cn("relative", className)}>
      <Tilt3D max={7} baseX={lean} perspective={1500} className="w-full">
        {/* The board itself: SVG floor with the agents standing on top of it. */}
        <div className="relative w-full" style={{ transformStyle: "preserve-3d" }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label="Agent town: four AI agents moving between their desks and the system core."
          >
            <TownFloor />
            <SystemCore />
          </svg>

          <div
            className="absolute inset-0"
            style={{ transformStyle: "preserve-3d" }}
          >
            {AGENTS.map((a) => (
              <AgentMarker
                key={a.id}
                agent={a}
                active={active === a.id}
                onHover={interactive ? setActive : () => {}}
                showBubble={showBubbles}
                scale={scale}
              />
            ))}
          </div>
        </div>
      </Tilt3D>

      {interactive && (
        <div className="pointer-events-none absolute inset-x-3 -bottom-2 flex justify-center">
          <m.div
            key={activeAgent?.id ?? "idle"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="glass hairline max-w-md rounded-xl px-4 py-2.5 text-center shadow-[0_20px_50px_-20px_rgba(0,0,0,0.95)]"
          >
            {activeAgent ? (
              <p className="text-[0.78rem] leading-snug text-ink-dim">
                <span
                  className="font-mono text-[0.7rem] tracking-widest"
                  style={{ color: activeAgent.hue }}
                >
                  {activeAgent.name.toUpperCase()} · {activeAgent.role.toUpperCase()}
                </span>
                <br />
                {activeAgent.spec}
              </p>
            ) : (
              <p className="font-mono text-[0.68rem] tracking-[0.18em] text-faint uppercase">
                Hover an agent to meet them
              </p>
            )}
          </m.div>
        </div>
      )}
    </div>
  );
}
