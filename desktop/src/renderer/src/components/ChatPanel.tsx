import { useEffect, useRef, useState } from "react";
import { m, AnimatePresence } from "motion/react";
import { ArrowUp, Brain, ChevronDown, Loader2, Mic, Square, TriangleAlert } from "lucide-react";
import type { AgentId, ChatMessage } from "@shared/types";
import { AGENTS, AGENT_LIST } from "@shared/agents";
import type { Runtime } from "../useRuntime";
import type { LiveVoice } from "../useLiveVoice";
import { cn } from "../lib/utils";

function Thinking({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (!text.trim()) return null;
  return (
    <div className="mb-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 font-mono text-[0.58rem] tracking-[0.14em] text-faint transition-colors hover:text-ink-dim"
      >
        <Brain className="h-3 w-3" />
        REASONING
        <ChevronDown
          className={cn("h-3 w-3 transition-transform", open && "rotate-180")}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.p
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="selectable overflow-hidden border-l border-white/10 pl-3 text-[0.74rem] leading-relaxed whitespace-pre-wrap text-faint"
          >
            {text}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function Bubble({ msg }: { msg: ChatMessage }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="selectable max-w-[80%] rounded-2xl rounded-br-md bg-white/[0.07] px-3.5 py-2.5 text-[0.84rem] leading-relaxed whitespace-pre-wrap text-ink-dim">
          {msg.text}
        </p>
      </div>
    );
  }

  if (msg.role === "system") {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-amber-glow/25 bg-amber-glow/[0.06] px-3.5 py-2.5">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-glow" />
        <p className="selectable text-[0.8rem] leading-relaxed text-ink-dim">{msg.text}</p>
      </div>
    );
  }

  const agent = msg.agentId ? AGENTS[msg.agentId] : null;

  return (
    <div className="flex justify-start">
      <div className="max-w-[88%]">
        {agent && (
          <span
            className="mb-1 flex items-center gap-1.5 font-mono text-[0.56rem] tracking-[0.2em]"
            style={{ color: agent.hue }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: agent.hue }}
            />
            {agent.name.toUpperCase()} · {agent.role.toUpperCase()}
          </span>
        )}
        <div className="hairline rounded-2xl rounded-bl-md bg-white/[0.03] px-3.5 py-2.5">
          {msg.thinking && <Thinking text={msg.thinking} />}
          <p className="selectable text-[0.84rem] leading-relaxed whitespace-pre-wrap text-ink">
            {msg.text}
            {msg.streaming && !msg.text && (
              <span className="text-faint">…</span>
            )}
            {msg.streaming && msg.text && (
              <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-blink bg-ice-300" />
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

const SUGGESTIONS = [
  "What's in my Downloads folder?",
  "Find every PDF on this PC and group them by year",
  "Open my Documents folder",
  "What are this machine's specs?",
];

export default function ChatPanel({
  runtime,
  voice,
}: {
  runtime: Runtime;
  voice: LiveVoice;
}) {
  const [input, setInput] = useState("");
  const [pinned, setPinned] = useState<AgentId | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // Follow the stream, but don't yank the view if the user scrolled up to read.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) el.scrollTop = el.scrollHeight;
  }, [runtime.messages]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  // Sending never blocks — a prompt sent while the crew is busy is queued
  // against whichever agent it routes to.
  const submit = () => {
    if (!input.trim()) return;
    runtime.send(input, pinned ?? undefined);
    setInput("");
  };

  return (
    <div className="flex h-full flex-col">
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {runtime.messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
            <div>
              <p className="font-display text-[1.05rem] font-semibold text-ink">
                Your crew is on duty.
              </p>
              <p className="mx-auto mt-1.5 max-w-xs text-[0.8rem] leading-relaxed text-muted">
                Ask for something and Nexora routes it to whoever fits. They can
                reach this whole machine — anything that changes it asks you first.
              </p>
            </div>
            <div className="flex w-full max-w-sm flex-col gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => runtime.send(s)}
                  className="hairline rounded-lg bg-white/[0.02] px-3 py-2 text-left text-[0.78rem] text-ink-dim transition-colors hover:bg-white/[0.05] hover:text-ink"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {runtime.messages.map((msg) => (
          <Bubble key={msg.id} msg={msg} />
        ))}
      </div>

      <div className="border-t border-white/[0.06] p-3">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="kicker text-faint">To</span>
          <button
            onClick={() => setPinned(null)}
            className={cn(
              "rounded-full px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.12em] transition-colors",
              pinned === null
                ? "bg-white/[0.10] text-ink"
                : "text-faint hover:bg-white/[0.05]",
            )}
          >
            AUTO
          </button>
          {AGENT_LIST.map((agent) => (
            <button
              key={agent.id}
              onClick={() => setPinned(pinned === agent.id ? null : agent.id)}
              className={cn(
                "rounded-full px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.12em] transition-colors",
                pinned === agent.id ? "text-void" : "text-faint hover:bg-white/[0.05]",
              )}
              style={
                pinned === agent.id
                  ? { background: agent.hue }
                  : undefined
              }
            >
              {agent.name.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="hairline flex items-end gap-2 rounded-xl bg-white/[0.03] p-2">
          {/* Mic sits with the input, so speaking and typing are the same
              action rather than two separate surfaces. */}
          <button
            onClick={voice.toggle}
            disabled={voice.state === "transcribing"}
            title={
              voice.live
                ? "Live — click to hang up"
                : "Go live: talk any time, it answers out loud"
            }
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all disabled:opacity-50"
            style={{
              background:
                voice.state === "listening" ? "#5df2c0" : "rgba(255,255,255,0.06)",
              color: voice.state === "listening" ? "#05060a" : "#a8b2c5",
              boxShadow:
                voice.state === "listening"
                  ? `0 0 ${8 + voice.level * 20}px ${1 + voice.level * 5}px rgba(93,242,192,0.5)`
                  : "none",
            }}
          >
            {voice.state === "transcribing" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
          </button>
          <textarea
            ref={box}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={
              runtime.busy ? "Queue the next task…" : "Ask your crew…"
            }
            className="selectable max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-[0.84rem] leading-relaxed text-ink outline-none placeholder:text-faint"
          />
          {/* Stop stays available while work is in flight, but never replaces
              send — queueing the next task shouldn't require waiting. */}
          {runtime.busy && (
            <button
              onClick={() => runtime.cancel()}
              title="Stop everything"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-ink transition-colors hover:bg-white/20"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>
          )}
          <button
            onClick={submit}
            disabled={!input.trim()}
            title={runtime.busy ? "Queue" : "Send"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-ice-400 to-vio-500 text-void transition-opacity disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
