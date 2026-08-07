import { useCallback, useState } from "react";
import { Settings2 } from "lucide-react";
import { useCrew } from "@/hooks/useCrew";
import { useVoice } from "@/hooks/useVoice";
import type { ProviderId } from "@/lib/providers";
import AgentBar from "@/components/AgentBar";
import Composer from "@/components/Composer";
import MessageList from "@/components/MessageList";
import SettingsSheet from "@/components/SettingsSheet";
import SetupScreen from "@/components/SetupScreen";
import VoiceOrb from "@/components/VoiceOrb";
import { LogoMark, Wordmark } from "@/components/Logo";

export default function App() {
  const crew = useCrew();
  const [showSettings, setShowSettings] = useState(false);
  const [reconfiguring, setReconfiguring] = useState<ProviderId | null>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const say = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 5000);
  }, []);

  const voice = useVoice({
    enabled: voiceOn,
    speakReplies: crew.settings.speakReplies,
    handsFree: crew.settings.handsFree,
    voice: crew.settings.cloudVoice,
    onUtterance: crew.send,
    onError: say,
  });

  if (!crew.ready) {
    return (
      <div className="flex h-full items-center justify-center bg-void">
        <LogoMark className="h-10 w-10 animate-pulse" />
      </div>
    );
  }

  if (reconfiguring !== null) {
    return (
      <SetupScreen
        initialProvider={reconfiguring}
        onDone={(provider, ollamaUrl) => {
          void (async () => {
            await crew.updateSettings(
              ollamaUrl ? { provider, ollamaUrl } : { provider },
            );
            await crew.refreshKeys();
            setReconfiguring(null);
            setShowSettings(false);
          })();
        }}
      />
    );
  }

  if (!crew.configured) {
    return (
      <SetupScreen
        initialProvider={crew.settings.provider}
        onDone={(provider, ollamaUrl) => {
          void (async () => {
            await crew.updateSettings(
              ollamaUrl ? { provider, ollamaUrl } : { provider },
            );
            await crew.refreshKeys();
          })();
        }}
      />
    );
  }

  const voiceActive = voice.state !== "off";

  return (
    <div className="flex h-full flex-col bg-void">
      {/* header */}
      <header className="pad-top flex items-center gap-3 border-b border-white/[0.06] px-4 pb-2.5">
        <LogoMark className="h-6 w-6" />
        <Wordmark className="!text-[0.78rem]" />
        <button
          onClick={() => setShowSettings(true)}
          aria-label="Settings"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-full text-ink-dim active:bg-white/[0.06]"
        >
          <Settings2 className="h-[1.05rem] w-[1.05rem]" />
        </button>
      </header>

      <AgentBar pinned={crew.pinned} active={crew.activeAgent} onPin={crew.setPinned} />

      {/* When voice is live the orb takes over — there is nothing to read
          while you are talking, and watching it respond is the point. */}
      {voiceActive ? (
        <div
          className="flex flex-1 flex-col items-center justify-center"
          onClick={() => voice.state === "speaking" && voice.interrupt()}
        >
          <VoiceOrb state={voice.state} level={voice.level} size={230} />
          <p className="mt-6 max-w-[16rem] text-center text-[0.8rem] leading-relaxed text-muted">
            {voice.state === "speaking"
              ? "Tap anywhere to cut in — or just start talking."
              : "Talk normally. It notices when you stop."}
          </p>
        </div>
      ) : (
        <MessageList messages={crew.messages} busy={crew.busy} />
      )}

      {notice && (
        <div className="mx-4 mb-2 rounded-xl border border-amber-glow/25 bg-amber-glow/[0.07] px-3 py-2 text-[0.76rem] leading-relaxed text-amber-glow/90">
          {notice}
        </div>
      )}

      <Composer
        busy={crew.busy}
        voiceState={voice.state}
        onSend={(text) => void crew.send(text)}
        onStop={crew.stop}
        onToggleVoice={() => setVoiceOn((v) => !v)}
      />

      {showSettings && (
        <SettingsSheet
          crew={crew}
          onClose={() => setShowSettings(false)}
          onReconfigure={(provider) => setReconfiguring(provider)}
        />
      )}
    </div>
  );
}
