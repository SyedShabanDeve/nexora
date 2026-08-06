import { Check, Loader2, X } from "lucide-react";
import { AGENTS, AGENT_LIST } from "@shared/agents";
import { PROVIDER_INFO, PROVIDER_ORDER } from "@shared/providers";
import type { AgentId, AgentStatus, TaskItem } from "@shared/types";
import type { Runtime } from "../useRuntime";
import { duration } from "../lib/utils";

const STATUS_COPY: Record<AgentStatus, string> = {
  offline: "offline",
  idle: "idle",
  thinking: "thinking",
  working: "working",
  reporting: "reporting",
};

function Roster({
  status,
  queued,
}: {
  status: Record<AgentId, AgentStatus>;
  queued: Record<AgentId, number>;
}) {
  return (
    <div className="space-y-1.5">
      {AGENT_LIST.map((agent) => {
        const state = status[agent.id];
        const active = state !== "idle";
        const waiting = queued[agent.id] ?? 0;
        return (
          <div
            key={agent.id}
            className="hairline flex items-center gap-2.5 rounded-lg bg-white/[0.02] px-2.5 py-2"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full transition-shadow"
              style={{
                background: agent.hue,
                opacity: active ? 1 : 0.45,
                boxShadow: active ? `0 0 8px 1px ${agent.hue}90` : "none",
              }}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.76rem] font-medium text-ink">
                {agent.name}
              </span>
              <span className="block truncate font-mono text-[0.55rem] tracking-[0.12em] text-faint uppercase">
                {agent.role}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {waiting > 0 && (
                <span
                  className="rounded-full bg-amber-glow/20 px-1.5 py-0.5 font-mono text-[0.5rem] text-amber-glow"
                  title={`${waiting} task(s) queued`}
                >
                  +{waiting}
                </span>
              )}
              <span
                className="font-mono text-[0.55rem] tracking-[0.1em] uppercase"
                style={{ color: active ? agent.hue : "#4d5568" }}
              >
                {STATUS_COPY[state]}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function TaskRow({ task }: { task: TaskItem }) {
  const agent = AGENTS[task.agentId];
  const Icon =
    task.state === "running" ? Loader2 : task.state === "done" ? Check : X;
  const tone =
    task.state === "running"
      ? "text-ice-400"
      : task.state === "done"
        ? "text-mint"
        : "text-amber-glow";

  return (
    <div className="flex items-start gap-2.5 px-1 py-2">
      <span
        className="mt-1 h-4 w-[2px] shrink-0 rounded-full"
        style={{ background: agent.hue }}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.74rem] text-ink-dim">
          {task.label}
        </span>
        <span className="selectable block truncate font-mono text-[0.58rem] text-faint">
          {task.detail}
        </span>
      </span>
      <span className={`flex shrink-0 items-center gap-1 ${tone}`}>
        <Icon className={`h-3 w-3 ${task.state === "running" ? "animate-spin" : ""}`} />
        <span className="font-mono text-[0.55rem]">
          {task.state === "running" ? "" : duration(task.startedAt, task.endedAt)}
        </span>
      </span>
    </div>
  );
}

export default function SidePanel({ runtime }: { runtime: Runtime }) {
  const settings = runtime.setup?.settings;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <section>
        <p className="kicker mb-2 text-faint">Crew</p>
        <Roster status={runtime.status} queued={runtime.queued} />
      </section>

      <section className="min-h-0 flex-1">
        <p className="kicker mb-1 flex items-center justify-between text-faint">
          <span>Task queue</span>
          <span className="text-ice-400">
            {runtime.openTaskCount > 0 ? `${runtime.openTaskCount} RUNNING` : ""}
          </span>
        </p>
        <div className="divide-y divide-white/[0.05]">
          {runtime.tasks.length === 0 ? (
            <p className="py-3 text-[0.74rem] leading-relaxed text-faint">
              Tool calls appear here as your crew works.
            </p>
          ) : (
            runtime.tasks.map((task) => <TaskRow key={task.id} task={task} />)
          )}
        </div>
      </section>

      <section className="hairline rounded-lg bg-white/[0.02] p-2.5">
        <p className="kicker mb-2 text-faint">Engine</p>

        {/* Provider switch. Only providers already configured are offered —
            an unconfigured one would just fail on the next send. */}
        <div className="flex gap-1">
          {PROVIDER_ORDER.map((id) => {
            const info = PROVIDER_INFO[id];
            const active = settings?.provider === id;
            const usable = runtime.setup?.hasKey[id] ?? false;
            return (
              <button
                key={id}
                disabled={!usable}
                onClick={() => runtime.updateSettings({ provider: id })}
                title={usable ? info.tagline : "Not configured yet — open settings"}
                className="flex-1 rounded px-1.5 py-1 font-mono text-[0.55rem] tracking-[0.08em] uppercase transition-colors disabled:opacity-30"
                style={
                  active
                    ? { background: `${info.hue}26`, color: info.hue }
                    : { color: "#4d5568" }
                }
              >
                {info.label}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {(settings ? PROVIDER_INFO[settings.provider].models : []).map((model) => (
            <button
              key={model}
              onClick={() =>
                settings && runtime.updateSettings({ models: { [settings.provider]: model } })
              }
              className={`rounded px-1.5 py-0.5 font-mono text-[0.53rem] transition-colors ${
                settings?.models[settings.provider] === model
                  ? "bg-white/[0.10] text-ink"
                  : "text-faint hover:bg-white/[0.05]"
              }`}
            >
              {model}
            </button>
          ))}
        </div>

        <dl className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5 font-mono text-[0.58rem]">
          <div className="flex justify-between gap-2">
            <dt className="text-faint">MODEL</dt>
            <dd className="truncate text-ink-dim">
              {settings ? settings.models[settings.provider] : ""}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-faint">ACCESS</dt>
            <dd className="text-mint">READ-ONLY</dd>
          </div>
        </dl>

        {/* Effort is an Anthropic-only control; the other backends ignore it. */}
        {settings?.provider === "anthropic" && (
          <div className="mt-2.5 flex gap-1">
            {(["low", "medium", "high"] as const).map((level) => (
              <button
                key={level}
                onClick={() => runtime.updateSettings({ effort: level })}
                className={`flex-1 rounded px-1.5 py-1 font-mono text-[0.55rem] tracking-[0.1em] uppercase transition-colors ${
                  settings?.effort === level
                    ? "bg-ice-500/20 text-ice-200"
                    : "text-faint hover:bg-white/[0.05]"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
