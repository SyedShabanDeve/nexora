import { Minus, Square, X, FolderOpen, Trash2, Settings2, Volume2, VolumeX } from "lucide-react";
import { PROVIDER_INFO } from "@shared/providers";
import type { Runtime } from "../useRuntime";
import type { Speech } from "../useSpeech";

function LogoMark() {
  return (
    <svg viewBox="0 0 40 40" className="h-4 w-4" fill="none" aria-hidden>
      <defs>
        <linearGradient id="tb-shell" x1="20" y1="2" x2="20" y2="38">
          <stop offset="0%" stopColor="#b3f2ff" />
          <stop offset="55%" stopColor="#45d9f8" />
          <stop offset="100%" stopColor="#7c66f5" />
        </linearGradient>
      </defs>
      <path
        d="M20 2.6 36.1 11.8v18.4L20 39.4 3.9 30.2V11.8z"
        stroke="url(#tb-shell)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="5.4" fill="#7fe9ff" />
    </svg>
  );
}

export default function TitleBar({
  runtime,
  speech,
  onOpenSetup,
}: {
  runtime: Runtime;
  speech: Speech;
  onOpenSetup: () => void;
}) {
  const settings = runtime.setup?.settings;
  const root = settings?.workspaceRoot ?? "";
  const short = root.length > 40 ? "…" + root.slice(-39) : root;
  const provider = settings ? PROVIDER_INFO[settings.provider] : null;

  return (
    <header className="drag-region flex h-10 shrink-0 items-center gap-3 border-b border-white/[0.06] bg-abyss px-3">
      <span className="flex items-center gap-2">
        <LogoMark />
        <span className="font-display text-[0.72rem] font-semibold tracking-[0.2em] text-ink">
          NEXORA
        </span>
        <span className="kicker text-faint">GEN 1</span>
      </span>

      {runtime.ready && provider && (
        <>
          <span className="h-4 w-px bg-white/10" />
          <span
            className="no-drag flex shrink-0 items-center gap-1.5 rounded px-1.5 py-1 font-mono text-[0.6rem] tracking-[0.1em]"
            style={{ color: provider.hue }}
            title={`${provider.label} · ${settings?.models[settings.provider]}`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: provider.hue }}
            />
            {provider.label.toUpperCase()}
          </span>
          <button
            onClick={runtime.pickWorkspace}
            title={root}
            className="no-drag flex min-w-0 items-center gap-1.5 rounded px-2 py-1 font-mono text-[0.62rem] text-faint transition-colors hover:bg-white/[0.05] hover:text-ink-dim"
          >
            <FolderOpen className="h-3 w-3 shrink-0" />
            <span className="truncate">{short}</span>
          </button>
        </>
      )}

      <div className="flex-1" />

      {runtime.ready && (
        <div className="no-drag flex items-center gap-1">
          <button
            onClick={() =>
              runtime.updateSettings({ speakReplies: !settings?.speakReplies })
            }
            title={
              !speech.hasVoices
                ? "No offline voices installed on this PC"
                : settings?.speakReplies
                  ? "Voice on — click to mute"
                  : "Voice off — click to have agents speak"
            }
            className="flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-white/[0.06]"
            style={{ color: settings?.speakReplies ? "#45d9f8" : "#4d5568" }}
          >
            {settings?.speakReplies ? (
              <Volume2 className={`h-3.5 w-3.5 ${speech.speaking ? "animate-pulse" : ""}`} />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            onClick={runtime.clearChat}
            title="Clear conversation"
            className="flex h-7 w-7 items-center justify-center rounded text-faint transition-colors hover:bg-white/[0.06] hover:text-ink-dim"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onOpenSetup}
            title="Provider & settings"
            className="flex h-7 w-7 items-center justify-center rounded text-faint transition-colors hover:bg-white/[0.06] hover:text-ink-dim"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="no-drag ml-1 flex items-center">
        <button
          onClick={() => window.nexora.window.minimize()}
          aria-label="Minimize"
          className="flex h-8 w-11 items-center justify-center text-faint transition-colors hover:bg-white/[0.07] hover:text-ink"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => window.nexora.window.maximize()}
          aria-label="Maximize"
          className="flex h-8 w-11 items-center justify-center text-faint transition-colors hover:bg-white/[0.07] hover:text-ink"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          onClick={() => window.nexora.window.close()}
          aria-label="Close"
          className="flex h-8 w-11 items-center justify-center text-faint transition-colors hover:bg-[#c42b1c] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
