import { useState } from "react";
import { Check, Loader2, MessageSquare, ListChecks, Terminal, X } from "lucide-react";
import { AGENTS } from "@shared/agents";
import type { Runtime } from "../useRuntime";
import type { Speech } from "../useSpeech";
import type { LiveVoice } from "../useLiveVoice";
import ChatPanel from "./ChatPanel";
import { cn, duration, relativeTime } from "../lib/utils";

type Tab = "chat" | "tasks" | "logs";

const TABS: { id: Tab; label: string; icon: typeof MessageSquare }[] = [
  { id: "chat", label: "CHAT", icon: MessageSquare },
  { id: "tasks", label: "TASKS", icon: ListChecks },
  { id: "logs", label: "LOGS", icon: Terminal },
];

function TaskList({ runtime }: { runtime: Runtime }) {
  if (runtime.tasks.length === 0) {
    return (
      <p className="p-4 text-[0.74rem] leading-relaxed text-faint">
        Tool calls appear here as your crew works — what ran, for whom, and how
        long it took.
      </p>
    );
  }

  return (
    <div className="divide-y divide-white/[0.05]">
      {runtime.tasks.map((task) => {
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
          <div key={task.id} className="flex items-start gap-2.5 px-3 py-2.5">
            <span
              className="mt-1 h-5 w-[2px] shrink-0 rounded-full"
              style={{ background: agent.hue }}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-1.5">
                <span
                  className="font-mono text-[0.52rem] tracking-[0.14em]"
                  style={{ color: agent.hue }}
                >
                  {agent.name.toUpperCase()}
                </span>
                <span className="text-[0.74rem] text-ink-dim">{task.label}</span>
              </span>
              <span className="selectable mt-0.5 block truncate font-mono text-[0.56rem] text-faint">
                {task.detail}
              </span>
            </span>
            <span className={`flex shrink-0 items-center gap-1 ${tone}`}>
              <Icon
                className={`h-3 w-3 ${task.state === "running" ? "animate-spin" : ""}`}
              />
              <span className="font-mono text-[0.52rem]">
                {task.state === "running" ? "" : duration(task.startedAt, task.endedAt)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function LogList({ runtime }: { runtime: Runtime }) {
  // A flat, timestamped trace of everything — the view you open when
  // something went wrong and you want the raw sequence.
  const lines = [
    ...runtime.tasks.map((task) => ({
      at: task.startedAt,
      hue: AGENTS[task.agentId].hue,
      tag: AGENTS[task.agentId].name.toUpperCase(),
      text: `${task.label} — ${task.detail ?? ""}`,
      level: task.state === "failed" ? "err" : "ok",
    })),
    ...runtime.messages
      .filter((m) => m.role === "system")
      .map((m) => ({
        at: m.createdAt,
        hue: "#ffc46b",
        tag: "SYSTEM",
        text: m.text,
        level: "err" as const,
      })),
  ].sort((a, b) => b.at - a.at);

  if (lines.length === 0) {
    return (
      <p className="p-4 text-[0.74rem] leading-relaxed text-faint">
        No activity logged yet.
      </p>
    );
  }

  return (
    <div className="selectable space-y-1 p-3 font-mono text-[0.6rem] leading-relaxed">
      {lines.map((line, i) => (
        <p key={i} className="flex gap-2">
          <span className="shrink-0 text-faint">{relativeTime(line.at)}</span>
          <span className="shrink-0" style={{ color: line.hue }}>
            {line.tag}
          </span>
          <span className={line.level === "err" ? "text-amber-glow" : "text-ink-dim"}>
            {line.text}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function RightPanel({
  runtime,
  speech,
  voice,
}: {
  runtime: Runtime;
  speech: Speech;
  voice: LiveVoice;
}) {
  const [tab, setTab] = useState<Tab>("chat");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-0.5 border-b border-white/[0.06] px-2 py-1.5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const count =
            id === "tasks" ? runtime.tasks.length : id === "logs" ? undefined : undefined;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-1.5 rounded px-2.5 py-1.5 font-mono text-[0.56rem] tracking-[0.14em] transition-colors",
                tab === id
                  ? "bg-white/[0.08] text-ink"
                  : "text-faint hover:text-ink-dim",
              )}
            >
              <Icon className="h-3 w-3" />
              {label}
              {count !== undefined && count > 0 && (
                <span className="rounded bg-white/10 px-1 text-[0.5rem] text-ink-dim">
                  {count}
                </span>
              )}
            </button>
          );
        })}

        <div className="flex-1" />

        {voice.live && (
          <span
            className="font-mono text-[0.5rem] tracking-[0.12em]"
            style={{ color: speech.speaking ? "#c0b6ff" : "#5df2c0" }}
          >
            LIVE {speech.speaking ? "· SPEAKING" : "· LISTENING"}
          </span>
        )}
      </div>

      {/* Chat stays mounted so its scroll position and draft survive tab
          switches — remounting it would drop whatever the user was typing. */}
      <div className={cn("min-h-0 flex-1", tab !== "chat" && "hidden")}>
        <ChatPanel runtime={runtime} voice={voice} />
      </div>
      {tab === "tasks" && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TaskList runtime={runtime} />
        </div>
      )}
      {tab === "logs" && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LogList runtime={runtime} />
        </div>
      )}
    </div>
  );
}
