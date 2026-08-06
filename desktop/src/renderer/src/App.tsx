import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { X } from "lucide-react";
import { useRuntime } from "./useRuntime";
import { useSpeech } from "./useSpeech";
import { useLiveVoice } from "./useLiveVoice";
import TitleBar from "./components/TitleBar";
import SetupScreen from "./components/SetupScreen";
import SystemPanel from "./components/SystemPanel";
import CoreGraph from "./components/CoreGraph";
import VoiceCore from "./components/VoiceCore";
import AgentTownPanel from "./components/AgentTownPanel";
import RightPanel from "./components/RightPanel";
import ApprovalPrompt from "./components/ApprovalPrompt";

export default function App() {
  const runtime = useRuntime();
  const [setupOpen, setSetupOpen] = useState(false);
  const settings = runtime.setup?.settings;

  const speech = useSpeech({
    language: settings?.language ?? "auto",
    gender: settings?.voiceGender ?? "female",
    voiceURI: settings?.voiceURI ?? null,
    engine: settings?.voiceEngine ?? "cloud",
    cloudVoice: settings?.cloudVoice ?? "Kore",
    enabled: settings?.speakReplies ?? false,
  });

  /**
   * Live voice holds the mic while the crew is working or talking, so it
   * never transcribes the agent's own reply and answers itself.
   */
  const voice = useLiveVoice({
    onTranscript: useCallback((text: string) => void runtime.send(text), [runtime]),
    isBusy: useCallback(
      () => runtime.busy || speech.speaking || runtime.pendingApproval !== null,
      [runtime.busy, runtime.pendingApproval, speech.speaking],
    ),
    onBargeIn: useCallback(() => {
      // Talking over the agent cuts it off — that's what makes it a
      // conversation rather than a broadcast.
      speech.stop();
    }, [speech]),
  });

  useEffect(() => {
    speech.announce(runtime.messages);
  }, [runtime.messages, speech]);

  useEffect(() => {
    if (runtime.messages.length === 0) speech.reset();
  }, [runtime.messages.length, speech]);

  useEffect(() => {
    if (runtime.setup && !runtime.ready) setSetupOpen(true);
  }, [runtime.setup, runtime.ready]);

  const showSetup = setupOpen || runtime.setup === null || !runtime.ready;

  // Open the channel once the workspace is actually on screen, when the user
  // has asked for it — so the app is usable without touching the keyboard.
  // Guarded by a ref because getUserMedia must not be called twice.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || showSetup || !settings?.autoLive) return;
    opened.current = true;
    voice.toggle();
  }, [showSetup, settings?.autoLive, voice]);

  return (
    <div className="flex h-full flex-col bg-void">
      <TitleBar
        runtime={runtime}
        speech={speech}
        onOpenSetup={() => setSetupOpen(true)}
      />

      <main className="relative min-h-0 flex-1">
        {runtime.setup === null ? (
          <div className="flex h-full items-center justify-center">
            <span className="kicker text-faint">STARTING…</span>
          </div>
        ) : !runtime.ready ? null : (
          <div className="grid h-full grid-cols-[210px_minmax(0,1fr)_330px] gap-px bg-white/[0.05] 2xl:grid-cols-[240px_minmax(0,1fr)_380px]">
            <aside className="min-h-0 overflow-hidden bg-abyss">
              <SystemPanel runtime={runtime} />
            </aside>

            <section className="grid min-h-0 grid-rows-[minmax(150px,32%)_minmax(0,1fr)] gap-px bg-white/[0.05]">
              <div className="grid min-h-0 grid-cols-[minmax(0,1fr)_minmax(190px,270px)] gap-px bg-white/[0.05]">
                <div className="min-h-0 bg-abyss p-2.5">
                  <CoreGraph runtime={runtime} onOpenSetup={() => setSetupOpen(true)} />
                </div>
                <div className="min-h-0 bg-abyss p-2">
                  <VoiceCore runtime={runtime} speech={speech} voice={voice} />
                </div>
              </div>

              <div className="min-h-0 bg-abyss p-2">
                <AgentTownPanel runtime={runtime} />
              </div>
            </section>

            <aside className="min-h-0 bg-surface">
              <RightPanel runtime={runtime} speech={speech} voice={voice} />
            </aside>
          </div>
        )}

        <AnimatePresence>
          {showSetup && (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 z-20 bg-void"
            >
              {runtime.ready && (
                <button
                  onClick={() => setSetupOpen(false)}
                  aria-label="Close settings"
                  className="absolute right-5 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.05] text-ink-dim transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <SetupScreen
                runtime={runtime}
                speech={speech}
                onDone={() => setSetupOpen(false)}
              />
            </m.div>
          )}
        </AnimatePresence>
      </main>

      {/* Sits above everything, including setup — an agent mid-task must be
          able to ask even while a settings panel is open. */}
      <ApprovalPrompt
        request={runtime.pendingApproval}
        onRespond={runtime.respondToApproval}
      />

      <AnimatePresence>
        {runtime.notice && (
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="glass hairline pointer-events-none fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full px-4 py-2 text-[0.76rem] text-ink-dim"
          >
            {runtime.notice}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
