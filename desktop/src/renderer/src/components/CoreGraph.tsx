import { Brain, Sparkles, Wrench, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { m } from "motion/react";
import type { Runtime } from "../useRuntime";
import { cn } from "../lib/utils";

/**
 * The four subsystems, wired to the core.
 *
 * Every node is real state rather than decoration: the counts come from the
 * live session, and a node lights up when the thing it represents is actually
 * in play — Skills glows while a tool is running, Memory while a thread grows.
 */

type NodeKey = "memory" | "soul" | "skills" | "settings";

const NODES: {
  key: NodeKey;
  label: string;
  icon: LucideIcon;
  hue: string;
}[] = [
  { key: "memory", label: "Memory", icon: Brain, hue: "#5df2c0" },
  { key: "soul", label: "Soul", icon: Sparkles, hue: "#c0b6ff" },
  { key: "skills", label: "Skills", icon: Wrench, hue: "#45d9f8" },
  { key: "settings", label: "Settings", icon: SlidersHorizontal, hue: "#ff8b8b" },
];

export default function CoreGraph({
  runtime,
  onOpenSetup,
}: {
  runtime: Runtime;
  onOpenSetup: () => void;
}) {
  const settings = runtime.setup?.settings;

  const detail: Record<NodeKey, string> = {
    memory: `${runtime.messages.length} turns`,
    soul: "4 agents",
    skills: `${runtime.openTaskCount > 0 ? runtime.openTaskCount : runtime.tasks.length} calls`,
    settings: settings?.provider.toUpperCase() ?? "—",
  };

  const live: Record<NodeKey, boolean> = {
    memory: runtime.messages.length > 0,
    soul: runtime.busy,
    skills: runtime.openTaskCount > 0,
    settings: false,
  };

  return (
    <div className="relative flex h-full items-center gap-1">
      {/* nodes */}
      <div className="relative z-10 flex shrink-0 flex-col gap-1.5">
        {NODES.map((node) => {
          const Icon = node.icon;
          const on = live[node.key];
          return (
            <button
              key={node.key}
              onClick={node.key === "settings" ? onOpenSetup : undefined}
              className={cn(
                "hairline flex w-[8.4rem] items-center gap-2 rounded-lg bg-[#0c121d] px-2 py-1.5 text-left transition-colors",
                node.key === "settings" && "hover:bg-white/[0.05]",
              )}
              style={on ? { boxShadow: `inset 0 0 0 1px ${node.hue}55` } : undefined}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-shadow"
                style={{
                  background: `${node.hue}1f`,
                  color: node.hue,
                  boxShadow: on ? `0 0 10px 0 ${node.hue}66` : "none",
                }}
              >
                <Icon className="h-3 w-3" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[0.7rem] leading-tight text-ink">
                  {node.label}
                </span>
                <span className="block truncate font-mono text-[0.5rem] tracking-[0.08em] text-faint uppercase">
                  {detail[node.key]}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* wiring — four curves converging on a junction, then one line out */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="h-full min-w-0 flex-1"
        aria-hidden
      >
        <defs>
          {NODES.map((node) => (
            <linearGradient key={node.key} id={`cg-${node.key}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={node.hue} stopOpacity="0.85" />
              <stop offset="100%" stopColor={node.hue} stopOpacity="0.12" />
            </linearGradient>
          ))}
        </defs>

        {NODES.map((node, i) => {
          // Nodes are evenly spaced down the left edge; all curves land on the
          // same junction so the bundle reads as one nervous system.
          const y = 14 + i * 24;
          const on = live[node.key];
          return (
            <g key={node.key}>
              <path
                d={`M0 ${y} C 34 ${y}, 32 50, 62 50`}
                fill="none"
                stroke={`url(#cg-${node.key})`}
                strokeWidth={on ? 1.6 : 1}
                vectorEffect="non-scaling-stroke"
                opacity={on ? 1 : 0.45}
              />
              {on && (
                <m.circle
                  r={1.6}
                  fill={node.hue}
                  vectorEffect="non-scaling-stroke"
                  animate={{ offsetDistance: ["0%", "100%"] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "linear", delay: i * 0.2 }}
                  style={{
                    offsetPath: `path("M0 ${y} C 34 ${y}, 32 50, 62 50")`,
                    offsetRotate: "0deg",
                  }}
                />
              )}
            </g>
          );
        })}

        {/* junction + trunk to the core */}
        <circle cx="62" cy="50" r="2" fill="#7fe9ff" opacity={runtime.busy ? 1 : 0.5} />
        <line
          x1="62"
          y1="50"
          x2="100"
          y2="50"
          stroke="#45d9f8"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          opacity={runtime.busy ? 0.9 : 0.35}
        />
        <circle cx="82" cy="50" r="1.2" fill="#7fe9ff" opacity={runtime.busy ? 0.9 : 0.35} />
      </svg>
    </div>
  );
}
