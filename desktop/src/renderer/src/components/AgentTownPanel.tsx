import { useState } from "react";
import { Users, Map } from "lucide-react";
import { AGENT_LIST } from "@shared/agents";
import type { AgentStatus } from "@shared/types";
import type { Runtime } from "../useRuntime";
import AgentTown from "./AgentTown";
import { cn } from "../lib/utils";

type Tab = "town" | "crew";

const STATUS_TONE: Record<AgentStatus, string> = {
  offline: "#4d5568",
  idle: "#4d5568",
  thinking: "#7fe9ff",
  working: "#5df2c0",
  reporting: "#c0b6ff",
};

export default function AgentTownPanel({ runtime }: { runtime: Runtime }) {
  const [tab, setTab] = useState<Tab>("town");
  const working = AGENT_LIST.filter((a) => runtime.status[a.id] !== "idle").length;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl bg-[#080d16]">
      {/* ---------- header ---------- */}
      <div className="flex shrink-0 items-center gap-3 border-b border-white/[0.06] px-3 py-2">
        <span className="kicker flex items-center gap-1.5 text-ice-400">
          <span className="h-1.5 w-1.5 rounded-full bg-ice-400" />
          Agent Town
        </span>

        <div className="flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
          {(
            [
              { id: "town" as const, label: "FLOOR", icon: Map },
              { id: "crew" as const, label: "CREW", icon: Users },
            ]
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-1.5 rounded px-2 py-1 font-mono text-[0.55rem] tracking-[0.12em] transition-colors",
                tab === id ? "bg-white/[0.10] text-ink" : "text-faint hover:text-ink-dim",
              )}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <span className="font-mono text-[0.55rem] tracking-[0.12em] text-faint">
          {working > 0 ? (
            <span className="text-mint">{working} ACTIVE</span>
          ) : (
            "ALL IDLE"
          )}
        </span>
      </div>

      {/* ---------- agent chips ---------- */}
      <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-white/[0.06] px-3 py-2">
        {AGENT_LIST.map((agent) => {
          const state = runtime.status[agent.id];
          const waiting = runtime.queued[agent.id] ?? 0;
          const on = state !== "idle";
          return (
            <button
              key={agent.id}
              onClick={() => runtime.send(`${agent.name}, what are you working on?`)}
              title={agent.blurb}
              className="hairline flex shrink-0 items-center gap-1.5 rounded-md bg-[#0d1420] px-2 py-1 transition-colors hover:bg-white/[0.05]"
            >
              <span
                className="flex h-4 w-4 items-center justify-center rounded font-mono text-[0.5rem] font-bold"
                style={{ background: agent.hue, color: "#05060a" }}
              >
                {agent.name[0]}
              </span>
              <span className="text-[0.68rem] text-ink">{agent.name}</span>
              <span
                className="h-1.5 w-1.5 rounded-full transition-shadow"
                style={{
                  background: STATUS_TONE[state],
                  boxShadow: on ? `0 0 6px 1px ${STATUS_TONE[state]}` : "none",
                }}
              />
              {waiting > 0 && (
                <span className="rounded bg-amber-glow/20 px-1 font-mono text-[0.48rem] text-amber-glow">
                  {waiting}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ---------- body ---------- */}
      <div className="min-h-0 flex-1 p-2">
        {tab === "town" ? (
          <AgentTown status={runtime.status} tasks={runtime.tasks} />
        ) : (
          <div className="grid h-full grid-cols-2 gap-2 overflow-y-auto">
            {AGENT_LIST.map((agent) => {
              const state = runtime.status[agent.id];
              return (
                <div
                  key={agent.id}
                  className="hairline rounded-lg bg-[#0d1420] p-2.5"
                  style={
                    state !== "idle"
                      ? { boxShadow: `inset 0 0 0 1px ${agent.hue}44` }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        background: agent.hue,
                        boxShadow:
                          state !== "idle" ? `0 0 8px 1px ${agent.hue}88` : "none",
                      }}
                    />
                    <span className="text-[0.78rem] font-medium text-ink">
                      {agent.name}
                    </span>
                    <span
                      className="ml-auto font-mono text-[0.5rem] tracking-[0.1em] uppercase"
                      style={{ color: STATUS_TONE[state] }}
                    >
                      {state}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[0.5rem] tracking-[0.12em] text-faint uppercase">
                    {agent.role}
                  </p>
                  <p className="mt-1.5 text-[0.66rem] leading-relaxed text-muted">
                    {agent.blurb}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ---------- status bar ---------- */}
      <div className="flex shrink-0 items-center gap-3 border-t border-white/[0.06] px-3 py-1.5 font-mono text-[0.53rem] tracking-[0.12em] text-faint">
        <span className="flex items-center gap-1.5 text-mint">
          <span className="h-1 w-1 rounded-full bg-mint" />
          ONLINE
        </span>
        <span>{runtime.tasks.length} TOOL RUNS</span>
        {runtime.queuedTotal > 0 && (
          <span className="text-amber-glow">{runtime.queuedTotal} QUEUED</span>
        )}
        <div className="flex-1" />
        <span className="truncate">
          {runtime.setup ? runtime.setup.settings.models[runtime.setup.settings.provider] : ""}
        </span>
      </div>
    </div>
  );
}
