import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { PERSONAS } from "@/lib/personas";
import type { StoredMessage } from "@/lib/storage";
import { LogoMark } from "./Logo";

/**
 * The conversation. No markdown renderer: replies are told to avoid tables
 * and headings because they wrap badly at this width, so the only formatting
 * worth handling is a fenced code block — and a library for that would cost
 * more than the feature.
 */

function CodeOrText({ text }: { text: string }) {
  if (!text.includes("```")) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  // Odd indices are the inside of a fence.
  const parts = text.split(/```(?:[a-zA-Z0-9]*\n)?/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre
            key={i}
            className="my-2 overflow-x-auto rounded-lg bg-black/40 p-3 font-mono text-[0.72rem] leading-relaxed text-ice-100"
          >
            <code>{part.replace(/\n$/, "")}</code>
          </pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap">
            {part}
          </span>
        ),
      )}
    </>
  );
}

function Empty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
      <LogoMark className="h-10 w-10 opacity-70" />
      <p className="mt-5 text-[0.92rem] font-medium text-ink-dim">The crew is listening.</p>
      <p className="mt-2 text-[0.8rem] leading-relaxed text-faint">
        Ask anything, or hold a conversation out loud with the button below.
        Aria explains, Kai debugs, Vera remembers, Orion plans.
      </p>
    </div>
  );
}

export default function MessageList({
  messages,
  busy,
}: {
  messages: StoredMessage[];
  busy: boolean;
}) {
  const bottom = useRef<HTMLDivElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const pinnedToBottom = useRef(true);

  // Only auto-scroll when the user is already at the bottom — yanking them
  // down while they're reading back is the most annoying thing a chat can do.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => {
      const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
      pinnedToBottom.current = gap < 120;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (pinnedToBottom.current) {
      bottom.current?.scrollIntoView({ block: "end" });
    }
  }, [messages]);

  if (messages.length === 0) return <Empty />;

  return (
    <div ref={scroller} className="flex-1 overflow-y-auto px-4 py-3">
      <div className="space-y-3">
        {messages.map((m) => {
          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="selectable max-w-[85%] rounded-2xl rounded-br-md bg-ice-500/15 px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-ice-100">
                  <span className="whitespace-pre-wrap">{m.text}</span>
                </div>
              </div>
            );
          }

          if (m.role === "system") {
            return (
              <div
                key={m.id}
                className={`flex gap-2 rounded-xl px-3 py-2.5 text-[0.78rem] leading-relaxed ${
                  m.error
                    ? "border border-red-500/25 bg-red-500/[0.07] text-red-300"
                    : "bg-white/[0.03] text-muted"
                }`}
              >
                {m.error && <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                <span className="selectable">{m.text}</span>
              </div>
            );
          }

          const agent = m.agentId ? PERSONAS[m.agentId] : null;
          const streaming = busy && !m.text;

          return (
            <div key={m.id}>
              {agent && (
                <div className="mb-1 flex items-center gap-1.5 px-0.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: agent.hue }}
                  />
                  <span
                    className="font-mono text-[0.6rem] tracking-[0.14em] uppercase"
                    style={{ color: agent.hue }}
                  >
                    {agent.name}
                  </span>
                </div>
              )}
              <div className="selectable max-w-[92%] rounded-2xl rounded-tl-md bg-white/[0.035] px-3.5 py-2.5 text-[0.88rem] leading-relaxed text-ink">
                {streaming ? (
                  <span className="inline-flex gap-1 py-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-dim"
                        style={{ animationDelay: `${i * 160}ms` }}
                      />
                    ))}
                  </span>
                ) : (
                  <CodeOrText text={m.text} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div ref={bottom} className="h-1" />
    </div>
  );
}
