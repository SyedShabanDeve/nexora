import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import { Mic, SendHorizonal } from "lucide-react";
import { useTypewriter } from "@/lib/useTypewriter";
import { cn } from "@/lib/utils";

type Msg = { from: "user" | "nexora"; text: string; agent?: string; hue?: string };

const SCRIPT: Msg[] = [
  { from: "user", text: "Kal ke client call ki tayari kardo." },
  {
    from: "nexora",
    text: "On it. Aria is pulling their last three emails and the signed scope, Vera is finding the invoice folder.",
  },
  { from: "user", text: "Aur pricing bhi compare kardo competitors se." },
  {
    from: "nexora",
    text: "Done — four competitors, same tier. You're 18% under the median. Brief is on your desktop as call-brief.pdf.",
    agent: "Aria",
    hue: "#45d9f8",
  },
];

function Bubble({ msg, typing }: { msg: Msg; typing: boolean }) {
  const { out } = useTypewriter(msg.text, 16, typing);
  const body = typing ? out : msg.text;
  const isUser = msg.from === "user";

  return (
    <m.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={cn("flex", isUser ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[0.74rem] leading-relaxed",
          isUser
            ? "rounded-br-md bg-white/[0.07] text-ink-dim"
            : "hairline rounded-bl-md bg-ice-500/[0.07] text-ink",
        )}
      >
        {!isUser && msg.agent && (
          <span
            className="mb-1 block font-mono text-[0.56rem] tracking-[0.2em]"
            style={{ color: msg.hue }}
          >
            VIA {msg.agent.toUpperCase()}
          </span>
        )}
        {body}
        {typing && body.length < msg.text.length && (
          <span className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 bg-ice-300 animate-blink" />
        )}
      </div>
    </m.div>
  );
}

export default function ChatPanel({ className }: { className?: string }) {
  const [count, setCount] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Roughly: type the message, hold, then reveal the next one.
    const current = SCRIPT[count - 1];
    const hold = current.from === "nexora" ? current.text.length * 16 + 1600 : 1400;

    const id = window.setTimeout(() => {
      setCount((c) => (c >= SCRIPT.length ? 1 : c + 1));
    }, hold);
    return () => window.clearTimeout(id);
  }, [count]);

  useEffect(() => {
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    });
  }, [count]);

  return (
    <div className={cn("flex h-full flex-col", className)}>
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
        <span className="font-mono text-[0.56rem] tracking-[0.22em] text-faint">
          CHAT
        </span>
        <span className="flex items-center gap-1.5 font-mono text-[0.56rem] tracking-[0.18em] text-ice-400">
          <span className="h-1 w-1 rounded-full bg-ice-400" />
          NEXORA ONLINE
        </span>
      </div>

      <div
        ref={scroller}
        className="flex-1 space-y-2.5 overflow-hidden px-3 py-3.5"
      >
        {SCRIPT.slice(0, count).map((msg, i) => (
          <Bubble key={`${count}-${i}`} msg={msg} typing={i === count - 1} />
        ))}
      </div>

      <div className="border-t border-white/[0.06] p-2.5">
        <div className="hairline flex items-center gap-2 rounded-full bg-white/[0.03] px-3 py-2">
          <span className="flex-1 truncate font-mono text-[0.62rem] text-faint">
            Type to Nexora…
          </span>
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3].map((i) => (
              <m.span
                key={i}
                className="w-[2px] rounded-full bg-ice-400"
                animate={{ height: [3, 11, 5, 9, 3] }}
                transition={{
                  duration: 1.3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.14,
                }}
              />
            ))}
            <Mic className="ml-1 h-3 w-3 text-ice-400" />
            <SendHorizonal className="h-3 w-3 text-faint" />
          </div>
        </div>
      </div>
    </div>
  );
}
