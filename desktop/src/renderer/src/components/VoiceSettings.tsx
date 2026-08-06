import { Cloud, HardDrive, Play, TriangleAlert, Volume2, VolumeX } from "lucide-react";
import type { Language, VoiceEngine, VoiceGender } from "@shared/types";
import { TTS_VOICES } from "@shared/voices";
import type { Runtime } from "../useRuntime";
import type { Speech } from "../useSpeech";
import { cn } from "../lib/utils";

/**
 * Voice controls: what language the crew answers in, and who they sound like.
 *
 * The engine choice matters more than it looks. Windows only has voices for
 * languages installed on the machine, so on a stock install Urdu is read by an
 * English voice — which is why the cloud engine is the default.
 */

const LANGUAGES: { id: Language; label: string; note: string }[] = [
  { id: "auto", label: "Auto", note: "Matches whatever you write in" },
  { id: "en", label: "English", note: "Always replies in English" },
  { id: "ur", label: "Urdu", note: "Roman Urdu, the way people type it" },
];

export default function VoiceSettings({
  runtime,
  speech,
}: {
  runtime: Runtime;
  speech: Speech;
}) {
  const settings = runtime.setup?.settings;
  if (!settings) return null;

  const cloud = settings.voiceEngine === "cloud";
  const cloudVoices = TTS_VOICES[settings.voiceGender];

  const systemVoices =
    settings.language === "auto"
      ? speech.options
      : speech.options.filter((v) =>
          settings.language === "ur"
            ? /^(ur|hi)/i.test(v.lang)
            : /^en/i.test(v.lang),
        );
  const shownSystem = systemVoices.length > 0 ? systemVoices : speech.options;

  return (
    <div className="space-y-4">
      {/* ---------- speak toggle ---------- */}
      <button
        onClick={() => runtime.updateSettings({ speakReplies: !settings.speakReplies })}
        className="hairline flex w-full items-center gap-2.5 rounded-lg bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
      >
        {settings.speakReplies ? (
          <Volume2 className="h-4 w-4 shrink-0 text-ice-400" />
        ) : (
          <VolumeX className="h-4 w-4 shrink-0 text-faint" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8rem] text-ink">Read replies aloud</span>
          <span className="block text-[0.7rem] text-faint">
            {settings.speakReplies ? "On" : "Off"}
          </span>
        </span>
        <span
          className="h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors"
          style={{ background: settings.speakReplies ? "#16bfe4" : "rgba(255,255,255,0.12)" }}
        >
          <span
            className="block h-3 w-3 rounded-full bg-white transition-transform"
            style={{ transform: settings.speakReplies ? "translateX(12px)" : "none" }}
          />
        </span>
      </button>

      {/* ---------- always-on voice ---------- */}
      <button
        onClick={() => runtime.updateSettings({ autoLive: !settings.autoLive })}
        className="hairline flex w-full items-center gap-2.5 rounded-lg bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8rem] text-ink">Open the mic on launch</span>
          <span className="block text-[0.7rem] leading-relaxed text-faint">
            Start talking straight away — no typing, no button
          </span>
        </span>
        <span
          className="h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors"
          style={{ background: settings.autoLive ? "#5df2c0" : "rgba(255,255,255,0.12)" }}
        >
          <span
            className="block h-3 w-3 rounded-full bg-white transition-transform"
            style={{ transform: settings.autoLive ? "translateX(12px)" : "none" }}
          />
        </span>
      </button>

      {/* ---------- language ---------- */}
      <div>
        <p className="kicker mb-2 text-faint">Language</p>
        <div className="flex gap-1">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.id}
              onClick={() => runtime.updateSettings({ language: lang.id })}
              title={lang.note}
              className={cn(
                "flex-1 rounded-md px-2 py-1.5 font-mono text-[0.58rem] tracking-[0.1em] uppercase transition-colors",
                settings.language === lang.id
                  ? "bg-ice-500/20 text-ice-200"
                  : "text-faint hover:bg-white/[0.05]",
              )}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- engine ---------- */}
      <div>
        <p className="kicker mb-2 text-faint">Voice engine</p>
        <div className="space-y-1.5">
          {(
            [
              {
                id: "cloud" as VoiceEngine,
                icon: Cloud,
                label: "Gemini voice",
                note: "Speaks Urdu properly. Uses your Gemini key.",
              },
              {
                id: "system" as VoiceEngine,
                icon: HardDrive,
                label: "Windows voice",
                note: "Instant and offline — English only on this PC.",
              },
            ]
          ).map(({ id, icon: Icon, label, note }) => (
            <button
              key={id}
              onClick={() => runtime.updateSettings({ voiceEngine: id })}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors",
                settings.voiceEngine === id
                  ? "hairline-strong bg-white/[0.06]"
                  : "hairline bg-white/[0.02] hover:bg-white/[0.04]",
              )}
            >
              <Icon
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: settings.voiceEngine === id ? "#45d9f8" : "#4d5568" }}
              />
              <span className="min-w-0">
                <span className="block text-[0.76rem] text-ink">{label}</span>
                <span className="block text-[0.68rem] leading-relaxed text-faint">
                  {note}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ---------- gender ---------- */}
      <div>
        <p className="kicker mb-2 text-faint">Voice</p>
        <div className="flex gap-1">
          {(["female", "male"] as VoiceGender[]).map((g) => (
            <button
              key={g}
              onClick={() =>
                runtime.updateSettings({
                  voiceGender: g,
                  voiceURI: null,
                  // Keep the cloud voice consistent with the gender choice.
                  cloudVoice: TTS_VOICES[g][0].id,
                })
              }
              className={cn(
                "flex-1 rounded-md px-2 py-1.5 font-mono text-[0.58rem] tracking-[0.1em] uppercase transition-colors",
                settings.voiceGender === g
                  ? "bg-vio-500/25 text-vio-300"
                  : "text-faint hover:bg-white/[0.05]",
              )}
            >
              {g === "female" ? "Female" : "Male"}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- the voices themselves ---------- */}
      {cloud ? (
        <div>
          <p className="kicker mb-2 text-faint">Gemini voices</p>
          <div className="space-y-1">
            {cloudVoices.map((voice) => {
              const chosen = settings.cloudVoice === voice.id;
              return (
                <div
                  key={voice.id}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
                    chosen ? "bg-white/[0.08]" : "hover:bg-white/[0.04]",
                  )}
                >
                  <button
                    onClick={() => runtime.updateSettings({ cloudVoice: voice.id })}
                    className="min-w-0 flex-1 text-left text-[0.74rem] text-ink"
                  >
                    {voice.label}
                  </button>
                  <button
                    onClick={() => void speech.previewCloud(voice.id)}
                    title="Hear it"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint transition-colors hover:bg-white/10 hover:text-ink"
                  >
                    <Play className="h-3 w-3 fill-current" />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-1.5 text-[0.68rem] leading-relaxed text-faint">
            Multilingual — the same voice speaks English and Urdu natively. If
            the quota runs out it drops to the Windows voice automatically.
          </p>
        </div>
      ) : (
        <div>
          {speech.languageMissing && settings.language === "ur" && (
            <p className="mb-2 flex items-start gap-1.5 rounded-lg border border-amber-glow/25 bg-amber-glow/[0.06] px-3 py-2 text-[0.7rem] leading-relaxed text-amber-glow">
              <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />
              <span>
                No Urdu or Hindi voice is installed, so Urdu will be read with
                an English accent. Switch to the Gemini voice above, or add one
                under Settings → Time &amp; Language → Language.
              </span>
            </p>
          )}
          <p className="kicker mb-2 text-faint">Windows voices · {shownSystem.length}</p>
          <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
            {shownSystem.map((voice) => {
              const chosen = settings.voiceURI === voice.uri;
              return (
                <div
                  key={voice.uri}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
                    chosen ? "bg-white/[0.08]" : "hover:bg-white/[0.04]",
                  )}
                >
                  <button
                    onClick={() =>
                      runtime.updateSettings({ voiceURI: chosen ? null : voice.uri })
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-[0.74rem] text-ink">
                      {voice.name}
                    </span>
                    <span className="block truncate font-mono text-[0.55rem] text-faint uppercase">
                      {voice.lang} · {voice.gender}
                    </span>
                  </button>
                  <button
                    onClick={() => speech.preview(voice.uri)}
                    title="Hear it"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-faint transition-colors hover:bg-white/10 hover:text-ink"
                  >
                    <Play className="h-3 w-3 fill-current" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {speech.notice && (
        <p className="flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-amber-glow">
          <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0" />
          {speech.notice}
        </p>
      )}
    </div>
  );
}
