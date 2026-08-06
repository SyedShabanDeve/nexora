import { m, AnimatePresence } from "motion/react";
import type { AgentId, AgentStatus, TaskItem } from "@shared/types";
import { AGENT_LIST, CORE_POINT } from "@shared/agents";

/**
 * The town, driven by real runtime state rather than a scripted loop: an
 * agent walks to the core when it is actually thinking or working, and
 * returns to its desk when the run ends.
 */

const AT_CORE: AgentStatus[] = ["thinking", "working"];

function statusLabel(status: AgentStatus): string {
  switch (status) {
    case "thinking":
      return "thinking";
    case "working":
      return "working";
    case "reporting":
      return "reporting";
    default:
      return "idle";
  }
}

export default function AgentTown({
  status,
  tasks,
}: {
  status: Record<AgentId, AgentStatus>;
  tasks: TaskItem[];
}) {
  const runningByAgent = new Map<AgentId, TaskItem>();
  for (const task of tasks) {
    if (task.state === "running" && !runningByAgent.has(task.agentId)) {
      runningByAgent.set(task.agentId, task);
    }
  }

  const anyActive = AGENT_LIST.some((a) => status[a.id] !== "idle");

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#0b111c]">
      {/* floor */}
      <div className="grid-floor absolute inset-0 opacity-70" />
      <div
        className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[70px] transition-opacity duration-700"
        style={{
          background: "radial-gradient(circle, rgba(69,217,248,0.22), transparent 70%)",
          opacity: anyActive ? 1 : 0.35,
        }}
      />

      {/* walls: a cross corridor, same plan as the marketing site */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <g stroke="rgba(255,255,255,0.10)" strokeWidth="0.35" vectorEffect="non-scaling-stroke">
          <line x1="41" y1="0" x2="41" y2="26" />
          <line x1="41" y1="42" x2="41" y2="58" />
          <line x1="41" y1="76" x2="41" y2="100" />
          <line x1="59" y1="0" x2="59" y2="26" />
          <line x1="59" y1="42" x2="59" y2="58" />
          <line x1="59" y1="76" x2="59" y2="100" />
          <line x1="0" y1="42" x2="26" y2="42" />
          <line x1="74" y1="42" x2="100" y2="42" />
          <line x1="0" y1="58" x2="26" y2="58" />
          <line x1="74" y1="58" x2="100" y2="58" />
        </g>
        <g stroke="#45d9f8" strokeWidth="0.4" opacity="0.3" vectorEffect="non-scaling-stroke">
          <line x1="41" y1="26" x2="41" y2="42" />
          <line x1="59" y1="26" x2="59" y2="42" />
          <line x1="41" y1="58" x2="41" y2="76" />
          <line x1="59" y1="58" x2="59" y2="76" />
        </g>
      </svg>

      {/* desks */}
      {AGENT_LIST.map((agent) => (
        <div
          key={`desk-${agent.id}`}
          className="absolute h-7 w-14 -translate-x-1/2 rounded-[3px] border border-white/10 bg-[#141d2c]"
          style={{
            left: `${agent.desk.x}%`,
            top: `${agent.desk.y + (agent.desk.y < 50 ? -9 : 5)}%`,
          }}
        >
          <span
            className="absolute left-1.5 top-1.5 block h-1.5 w-6 rounded-sm opacity-60"
            style={{ background: agent.hue }}
          />
        </div>
      ))}

      {/* the core */}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${CORE_POINT.x}%`, top: `${CORE_POINT.y}%` }}
      >
        <m.div
          animate={anyActive ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className="relative flex h-9 w-9 items-center justify-center"
        >
          <span
            className="absolute inset-0 rounded-full border"
            style={{
              borderColor: anyActive ? "#7fe9ff" : "rgba(127,233,255,0.3)",
            }}
          />
          <span
            className="h-3 w-3 rounded-full"
            style={{
              background: "#9fefff",
              boxShadow: anyActive ? "0 0 18px 5px rgba(127,233,255,0.55)" : "none",
            }}
          />
        </m.div>
      </div>

      {/* agents */}
      {AGENT_LIST.map((agent) => {
        const state = status[agent.id];
        const atCore = AT_CORE.includes(state);
        const task = runningByAgent.get(agent.id);
        const target = atCore ? CORE_POINT : agent.desk;

        return (
          <m.div
            key={agent.id}
            className="absolute z-10"
            initial={false}
            animate={{ left: `${target.x}%`, top: `${target.y}%` }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: `${agent.desk.x}%`, top: `${agent.desk.y}%` }}
          >
            <div className="-translate-x-1/2 -translate-y-1/2">
              <span className="relative flex items-center justify-center">
                {state !== "idle" && (
                  <m.span
                    className="absolute rounded-full border"
                    style={{ borderColor: agent.hue, width: 20, height: 20 }}
                    animate={{ scale: [1, 2.4], opacity: [0.6, 0] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <span
                  className="relative flex h-4 w-4 items-center justify-center rounded-full transition-shadow duration-500"
                  style={{
                    background: agent.hue,
                    boxShadow: state !== "idle" ? `0 0 14px 3px ${agent.hue}80` : "none",
                    opacity: state === "idle" ? 0.55 : 1,
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              </span>

              <span
                className="absolute left-1/2 top-5 -translate-x-1/2 font-mono text-[0.5rem] tracking-[0.14em] whitespace-nowrap"
                style={{ color: state === "idle" ? "#5b6478" : "#dbe6f5" }}
              >
                {agent.name.toUpperCase()}
              </span>

              <AnimatePresence>
                {state !== "idle" && (
                  <m.span
                    initial={{ opacity: 0, y: 4, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="absolute bottom-5 left-1/2 block max-w-[13rem] -translate-x-1/2 truncate rounded-full px-2 py-0.5 font-mono text-[0.5rem] whitespace-nowrap"
                    style={{
                      background: "rgba(7,10,18,0.95)",
                      border: `1px solid ${agent.hue}66`,
                      color: "#dbe6f5",
                    }}
                  >
                    {task ? `${task.label} · ${task.detail ?? ""}` : statusLabel(state)}
                  </m.span>
                )}
              </AnimatePresence>
            </div>
          </m.div>
        );
      })}
    </div>
  );
}
