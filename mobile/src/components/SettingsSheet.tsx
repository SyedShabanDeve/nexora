import { useEffect, useState } from "react";
import { Check, ChevronRight, Loader2, Trash2, X } from "lucide-react";
import { TTS_VOICES } from "@shared/voices";
import { listModels, type ProviderId } from "@/lib/providers";
import { clearKey, readKey, type Language, type VoiceGender } from "@/lib/storage";
import type { Crew } from "@/hooks/useCrew";

const PROVIDER_LABEL: Record<ProviderId, string> = {
  gemini: "Gemini",
  anthropic: "Claude",
  ollama: "Your own PC",
};

const LANGUAGES: { id: Language; label: string; hint: string }[] = [
  { id: "auto", label: "Match me", hint: "Replies in whatever you wrote in" },
  { id: "en", label: "English", hint: "Always English" },
  { id: "ur", label: "Roman Urdu", hint: "Urdu in Latin script, how people type it" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 first:mt-0">
      <p className="kicker mb-2.5 px-1 text-faint">{title}</p>
      <div className="overflow-hidden rounded-2xl bg-white/[0.025] hairline">{children}</div>
    </div>
  );
}

function Row({
  label,
  hint,
  right,
  onClick,
}: {
  label: string;
  hint?: string;
  right?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className="flex w-full items-center gap-3 border-b border-white/[0.05] px-4 py-3 text-left last:border-b-0 disabled:cursor-default"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[0.86rem] text-ink">{label}</p>
        {hint && <p className="mt-0.5 text-[0.72rem] leading-relaxed text-faint">{hint}</p>}
      </div>
      {right}
    </button>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <span
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
        on ? "bg-ice-500" : "bg-white/[0.12]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          on ? "translate-x-[1.15rem]" : "translate-x-0.5"
        }`}
      />
    </span>
  );
}

export default function SettingsSheet({
  crew,
  onClose,
  onReconfigure,
}: {
  crew: Crew;
  onClose: () => void;
  onReconfigure: (provider: ProviderId) => void;
}) {
  const { settings, updateSettings, clearChat, refreshKeys } = crew;
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [showModels, setShowModels] = useState(false);

  // The model list comes from the provider, never from a hardcoded table —
  // a stale suggestion eventually points at something that 404s.
  useEffect(() => {
    if (!showModels) return;
    let cancelled = false;
    void (async () => {
      setLoadingModels(true);
      setModelError(null);
      const key = await readKey(settings.provider);
      const result = await listModels(settings.provider, key, settings.ollamaUrl);
      if (cancelled) return;
      setLoadingModels(false);
      if (result.ok) setModels(result.models);
      else setModelError(result.error);
    })();
    return () => {
      cancelled = true;
    };
  }, [showModels, settings.provider, settings.ollamaUrl]);

  const voices = TTS_VOICES[settings.voiceGender as VoiceGender];

  return (
    <div className="pad-top pad-bottom fixed inset-0 z-50 flex flex-col bg-void">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="font-display text-[1.15rem] font-bold text-ink">Settings</h2>
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-ink-dim active:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-8">
        <Section title="Engine">
          <Row
            label={PROVIDER_LABEL[settings.provider]}
            hint="Tap to switch engine or replace your key"
            right={<ChevronRight className="h-4 w-4 shrink-0 text-faint" />}
            onClick={() => onReconfigure(settings.provider)}
          />
          <Row
            label="Model"
            hint={settings.models[settings.provider]}
            right={<ChevronRight className="h-4 w-4 shrink-0 text-faint" />}
            onClick={() => setShowModels((v) => !v)}
          />
          {showModels && (
            <div className="border-b border-white/[0.05] bg-black/20 px-4 py-3 last:border-b-0">
              {loadingModels && (
                <p className="flex items-center gap-2 text-[0.78rem] text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Asking {PROVIDER_LABEL[settings.provider]} what it has…
                </p>
              )}
              {modelError && <p className="text-[0.78rem] text-red-300">{modelError}</p>}
              {!loadingModels && !modelError && (
                <div className="max-h-56 space-y-1 overflow-y-auto">
                  {models.map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        void updateSettings({ models: { [settings.provider]: m } });
                        setShowModels(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left active:bg-white/[0.05]"
                    >
                      <span className="min-w-0 flex-1 truncate font-mono text-[0.72rem] text-ink-dim">
                        {m}
                      </span>
                      {m === settings.models[settings.provider] && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-ice-400" />
                      )}
                    </button>
                  ))}
                  {models.length === 0 && (
                    <p className="text-[0.78rem] text-faint">Nothing came back.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </Section>

        <Section title="Language">
          {LANGUAGES.map((l) => (
            <Row
              key={l.id}
              label={l.label}
              hint={l.hint}
              right={
                settings.language === l.id ? (
                  <Check className="h-4 w-4 shrink-0 text-ice-400" />
                ) : undefined
              }
              onClick={() => void updateSettings({ language: l.id })}
            />
          ))}
        </Section>

        <Section title="Voice">
          <Row
            label="Read replies aloud"
            right={
              <Toggle
                on={settings.speakReplies}
                onChange={(v) => void updateSettings({ speakReplies: v })}
              />
            }
          />
          <Row
            label="Keep listening"
            hint="Carry on the conversation without tapping between turns"
            right={
              <Toggle
                on={settings.handsFree}
                onChange={(v) => void updateSettings({ handsFree: v })}
              />
            }
          />
          <Row
            label="Voice"
            hint={
              settings.voiceGender === "female"
                ? "Female voices"
                : "Male voices"
            }
            right={
              <div className="flex gap-1">
                {(["female", "male"] as VoiceGender[]).map((g) => (
                  <span
                    key={g}
                    onClick={(e) => {
                      e.stopPropagation();
                      void updateSettings({
                        voiceGender: g,
                        cloudVoice: TTS_VOICES[g][0].id,
                      });
                    }}
                    className={`rounded-full px-2.5 py-1 text-[0.7rem] ${
                      settings.voiceGender === g
                        ? "bg-ice-500/20 text-ice-200"
                        : "text-faint"
                    }`}
                  >
                    {g === "female" ? "Female" : "Male"}
                  </span>
                ))}
              </div>
            }
          />
          {voices.map((v) => (
            <Row
              key={v.id}
              label={v.label}
              right={
                settings.cloudVoice === v.id ? (
                  <Check className="h-4 w-4 shrink-0 text-ice-400" />
                ) : undefined
              }
              onClick={() => void updateSettings({ cloudVoice: v.id })}
            />
          ))}
        </Section>

        <Section title="Conversation">
          <Row
            label="Clear everything"
            hint="Wipes the chat and what the crew remembers, on this phone"
            right={<Trash2 className="h-4 w-4 shrink-0 text-red-400" />}
            onClick={() => void clearChat()}
          />
          <Row
            label="Forget my API key"
            hint={`Removes the saved ${PROVIDER_LABEL[settings.provider]} key from this device`}
            right={<Trash2 className="h-4 w-4 shrink-0 text-red-400" />}
            onClick={() => {
              void (async () => {
                await clearKey(settings.provider);
                await refreshKeys();
              })();
            }}
          />
        </Section>

        <div className="mt-6 rounded-2xl bg-white/[0.02] px-4 py-3.5 hairline">
          <p className="text-[0.74rem] leading-relaxed text-muted">
            On this phone the crew can talk, and that's all — no files, no other
            apps, no reminders. The Windows and macOS build can read and write
            files, open apps and run commands on your machine, each one asking
            you first.
          </p>
          <p className="mt-2 text-[0.74rem] leading-relaxed text-faint">
            Controlling your PC from this phone isn't built yet.
          </p>
        </div>

        <p className="mt-5 text-center font-mono text-[0.6rem] tracking-[0.16em] text-faint uppercase">
          Nexora 0.1.0 · free forever
        </p>
      </div>
    </div>
  );
}
