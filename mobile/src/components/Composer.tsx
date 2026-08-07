import { useRef, useState } from "react";
import { ArrowUp, Mic, Square } from "lucide-react";
import type { VoiceState } from "@/hooks/useVoice";

const VOICE_LABEL: Record<VoiceState, string> = {
  off: "",
  listening: "Listening…",
  hearing: "Go on…",
  thinking: "Thinking…",
  speaking: "Tap to interrupt",
};

export default function Composer({
  busy,
  voiceState,
  onSend,
  onStop,
  onToggleVoice,
}: {
  busy: boolean;
  voiceState: VoiceState;
  onSend: (text: string) => void;
  onStop: () => void;
  onToggleVoice: () => void;
}) {
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement | null>(null);
  const voiceOn = voiceState !== "off";

  function grow() {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    // Caps at roughly five lines, then scrolls — a composer that eats the
    // screen is worse than one that scrolls.
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }

  function submit() {
    const value = text.trim();
    if (!value || busy) return;
    onSend(value);
    setText("");
    requestAnimationFrame(grow);
  }

  return (
    <div className="pad-bottom border-t border-white/[0.06] bg-abyss/95 backdrop-blur-xl">
      {voiceOn && (
        <div className="flex items-center justify-center gap-2 py-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice-400" />
          <span className="font-mono text-[0.62rem] tracking-[0.16em] text-ice-300 uppercase">
            {VOICE_LABEL[voiceState]}
          </span>
        </div>
      )}

      <div className="flex items-end gap-2 px-3 py-2.5">
        <button
          onClick={onToggleVoice}
          aria-label={voiceOn ? "Turn voice off" : "Talk to the crew"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
            voiceOn
              ? "bg-gradient-to-br from-ice-400 to-vio-500 text-void"
              : "hairline bg-white/[0.03] text-ink-dim active:bg-white/[0.07]"
          }`}
        >
          <Mic className="h-[1.15rem] w-[1.15rem]" />
        </button>

        <textarea
          ref={area}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            grow();
          }}
          onKeyDown={(e) => {
            // Enter sends on a hardware keyboard; the on-screen one sends
            // via the button, so Shift+Enter still makes a newline.
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder="Ask the crew…"
          className="hairline max-h-[132px] min-h-[2.75rem] flex-1 resize-none rounded-[1.375rem] bg-white/[0.03] px-4 py-[0.7rem] text-[0.9rem] leading-snug text-ink placeholder:text-faint focus:outline-none focus:hairline-strong"
        />

        {busy ? (
          <button
            onClick={onStop}
            aria-label="Stop"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-ink active:bg-white/[0.12]"
          >
            <Square className="h-4 w-4" fill="currentColor" />
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!text.trim()}
            aria-label="Send"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ice-400 to-vio-500 text-void disabled:opacity-30"
          >
            <ArrowUp className="h-[1.15rem] w-[1.15rem]" />
          </button>
        )}
      </div>
    </div>
  );
}
