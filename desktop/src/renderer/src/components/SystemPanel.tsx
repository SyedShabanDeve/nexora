import { useEffect, useState } from "react";
import { Activity, FolderOpen, HardDrive, Cpu } from "lucide-react";
import type { Vitals } from "@shared/types";
import { AGENTS } from "@shared/agents";
import type { Runtime } from "../useRuntime";
import { relativeTime } from "../lib/utils";

/**
 * Left rail. Where the reference design puts a decorative satellite map, this
 * shows what the machine is actually doing — the panel earns its space.
 */

function Meter({ label, value, suffix, hue }: {
  label: string;
  value: number;
  suffix: string;
  hue: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between font-mono text-[0.55rem] tracking-[0.12em]">
        <span className="text-faint">{label}</span>
        <span style={{ color: hue }}>
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.min(100, value)}%`, background: hue }}
        />
      </div>
    </div>
  );
}

function uptime(ms: number): string {
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function SystemPanel({ runtime }: { runtime: Runtime }) {
  const [vitals, setVitals] = useState<Vitals | null>(null);

  useEffect(() => {
    let alive = true;
    const poll = async () => {
      const next = await window.nexora.getVitals();
      if (alive) setVitals(next);
    };
    void poll();
    // Two seconds is frequent enough to feel live without burning CPU to
    // measure CPU.
    const timer = window.setInterval(poll, 2000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const root = runtime.setup?.settings.workspaceRoot ?? "";
  const recent = runtime.tasks.slice(0, 9);

  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto p-2">
      {/* ---------- machine ---------- */}
      <section className="hairline rounded-lg bg-[#0a0f18] p-2.5">
        <p className="kicker mb-2.5 flex items-center gap-1.5 text-ice-400">
          <Cpu className="h-3 w-3" />
          System Core
        </p>

        <div className="space-y-2.5">
          <Meter label="CPU" value={vitals?.cpu ?? 0} suffix="%" hue="#45d9f8" />
          <Meter label="MEMORY" value={vitals?.memPercent ?? 0} suffix="%" hue="#9c8dff" />
        </div>

        <dl className="mt-3 space-y-1 border-t border-white/[0.06] pt-2.5 font-mono text-[0.53rem]">
          <div className="flex justify-between gap-2">
            <dt className="text-faint">RAM</dt>
            <dd className="text-ink-dim">
              {vitals ? `${vitals.memUsedGb} / ${vitals.memTotalGb} GB` : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-faint">CORES</dt>
            <dd className="text-ink-dim">{vitals?.cores ?? "—"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-faint">SESSION</dt>
            <dd className="text-ink-dim">{vitals ? uptime(vitals.uptimeMs) : "—"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-faint">TOOL RUNS</dt>
            <dd className="text-mint">{vitals?.toolCalls ?? 0}</dd>
          </div>
        </dl>

        {vitals && (
          <p className="mt-2 truncate font-mono text-[0.5rem] text-faint" title={vitals.cpuModel}>
            {vitals.cpuModel}
          </p>
        )}
      </section>

      {/* ---------- workspace ---------- */}
      <section className="hairline rounded-lg bg-[#0a0f18] p-2.5">
        <p className="kicker mb-2 flex items-center gap-1.5 text-ice-400">
          <HardDrive className="h-3 w-3" />
          Workspace
        </p>
        <button
          onClick={runtime.pickWorkspace}
          title={root}
          className="flex w-full items-start gap-1.5 rounded text-left transition-colors hover:text-ice-300"
        >
          <FolderOpen className="mt-0.5 h-3 w-3 shrink-0 text-faint" />
          <span className="min-w-0 flex-1 break-all font-mono text-[0.55rem] leading-relaxed text-ink-dim">
            {root}
          </span>
        </button>
        <p className="mt-2 rounded bg-mint/10 px-2 py-1 text-center font-mono text-[0.5rem] tracking-[0.14em] text-mint">
          READ-ONLY ACCESS
        </p>
      </section>

      {/* ---------- activity ---------- */}
      <section className="hairline min-h-0 flex-1 rounded-lg bg-[#0a0f18] p-2.5">
        <p className="kicker mb-2 flex items-center gap-1.5 text-ice-400">
          <Activity className="h-3 w-3" />
          Activity
        </p>

        {recent.length === 0 ? (
          <p className="text-[0.6rem] leading-relaxed text-faint">
            Nothing yet. Tool runs appear here as your crew works.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {recent.map((task) => (
              <li key={task.id} className="flex items-start gap-1.5">
                <span
                  className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    background: AGENTS[task.agentId].hue,
                    opacity: task.state === "running" ? 1 : 0.45,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.6rem] leading-tight text-ink-dim">
                    {task.label}
                  </span>
                  <span className="block truncate font-mono text-[0.5rem] text-faint">
                    {relativeTime(task.startedAt)} · {task.detail}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
