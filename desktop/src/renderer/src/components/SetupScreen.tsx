import { useCallback, useEffect, useState } from "react";
import { m } from "motion/react";
import {
  ArrowRight,
  Check,
  ExternalLink,
  FolderOpen,
  Lock,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import type { OllamaStatus, ProviderId } from "@shared/types";
import { PROVIDER_INFO, PROVIDER_ORDER } from "@shared/providers";
import type { Runtime } from "../useRuntime";
import type { Speech } from "../useSpeech";
import VoiceSettings from "./VoiceSettings";
import { cn } from "../lib/utils";

function ProviderCard({
  id,
  selected,
  configured,
  onSelect,
}: {
  id: ProviderId;
  selected: boolean;
  configured: boolean;
  onSelect: () => void;
}) {
  const info = PROVIDER_INFO[id];
  return (
    <button
      onClick={onSelect}
      className={cn(
        "relative w-full rounded-xl px-3.5 py-3 text-left transition-all",
        selected ? "hairline-strong bg-white/[0.06]" : "hairline bg-white/[0.02] hover:bg-white/[0.04]",
      )}
    >
      <span className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{
            background: info.hue,
            boxShadow: selected ? `0 0 10px 2px ${info.hue}80` : "none",
          }}
        />
        <span className="text-[0.86rem] font-medium text-ink">{info.label}</span>
        <span
          className="rounded px-1.5 py-0.5 font-mono text-[0.5rem] tracking-[0.12em]"
          style={{ background: `${info.hue}22`, color: info.hue }}
        >
          {info.cost}
        </span>
        {configured && (
          <Check className="ml-auto h-3.5 w-3.5 text-mint" aria-label="configured" />
        )}
      </span>
      <span className="mt-1 block text-[0.75rem] leading-relaxed text-muted">
        {info.tagline}
      </span>
    </button>
  );
}

export default function SetupScreen({
  runtime,
  speech,
  onDone,
}: {
  runtime: Runtime;
  speech: Speech;
  onDone: () => void;
}) {
  const settings = runtime.setup?.settings;
  const provider: ProviderId = settings?.provider ?? "gemini";
  const info = PROVIDER_INFO[provider];
  const configured = runtime.setup?.hasKey ?? {
    anthropic: false,
    gemini: false,
    ollama: true,
  };

  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [ollama, setOllama] = useState<OllamaStatus | null>(null);
  const [probing, setProbing] = useState(false);
  const [available, setAvailable] = useState<string[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [listing, setListing] = useState(false);

  const probe = useCallback(async () => {
    setProbing(true);
    setOllama(await runtime.probeOllama());
    setProbing(false);
  }, [runtime]);

  // Checking the daemon on select saves the user a confusing first failure.
  useEffect(() => {
    if (provider === "ollama") probe();
  }, [provider, probe]);

  /**
   * Ask the provider which models this key can actually use. Suggestions in
   * `shared/providers.ts` are only a fallback for before the key is saved —
   * once we can ask, we ask, because a guessed model id 404s at send time.
   */
  const refreshModels = useCallback(async () => {
    setListing(true);
    setListError(null);
    const result = await runtime.listModels(provider);
    setListing(false);
    if (result.ok) {
      setAvailable(result.models);
    } else {
      setAvailable(null);
      setListError(result.error);
    }
  }, [runtime, provider]);

  useEffect(() => {
    setAvailable(null);
    setListError(null);
    if (configured[provider]) void refreshModels();
  }, [provider, configured, refreshModels]);

  const choose = (id: ProviderId) => {
    setKey("");
    setError(null);
    runtime.updateSettings({ provider: id });
  };

  const submit = async () => {
    setSaving(true);
    setError(null);
    const result = await runtime.saveKey(provider, key);
    setSaving(false);
    if (result.ok) {
      setKey("");
      // The key is live now, so the real model list is finally available —
      // fetch it before leaving rather than letting a stale id fail later.
      await refreshModels();
    } else {
      setError(result.error ?? "Couldn't save that key.");
    }
  };

  const modelValue = settings?.models[provider] ?? "";

  // For Ollama the truth is what's actually pulled, not our suggestion list —
  // offering a model the daemon doesn't have just produces a failed send.
  const isOllama = provider === "ollama";
  const pulled = ollama?.models ?? [];

  // Prefer what the provider says it has; fall back to suggestions only until
  // we're able to ask (i.e. before a key is saved).
  const live = isOllama ? (ollama?.ok ? pulled : null) : available;
  const modelOptions = live ?? info.models;
  const modelMissing =
    live !== null && live.length > 0 && !live.includes(modelValue);
  const canEnter = isOllama && ollama?.ok === true && !modelMissing && pulled.length > 0;

  return (
    <div className="relative flex h-full items-start justify-center overflow-y-auto p-8">
      <div className="grid-floor pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute left-1/2 top-1/4 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-ice-500/[0.07] blur-[110px]" />

      <m.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md pb-8"
      >
        <h1 className="font-display text-[1.6rem] leading-tight font-bold tracking-tight text-ink">
          Pick your engine
        </h1>
        <p className="mt-2 text-[0.85rem] leading-relaxed text-muted">
          Nexora runs on whichever model you connect. Two of these are free.
        </p>

        <div className="mt-5 space-y-2">
          {PROVIDER_ORDER.map((id) => (
            <ProviderCard
              key={id}
              id={id}
              selected={provider === id}
              configured={configured[id]}
              onSelect={() => choose(id)}
            />
          ))}
        </div>

        {/* ---------- credential / status ---------- */}
        <div className="mt-6">
          {info.needsKey ? (
            <>
              <label className="kicker mb-2 block text-faint">
                {info.label} API key
              </label>
              <input
                type="password"
                value={key}
                onChange={(e) => {
                  setKey(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder={info.keyHint}
                spellCheck={false}
                className="selectable hairline w-full rounded-xl bg-white/[0.03] px-3.5 py-3 font-mono text-[0.8rem] text-ink outline-none placeholder:text-faint focus:hairline-strong"
              />

              {error && (
                <p className="mt-2 flex items-start gap-1.5 text-[0.76rem] text-amber-glow">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              )}

              <button
                onClick={submit}
                disabled={!key.trim() || saving}
                className="group mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-ice-500 to-vio-500 text-[0.85rem] font-semibold text-void transition-all hover:shadow-[0_10px_36px_-10px_rgba(69,217,248,0.7)] disabled:opacity-40 disabled:shadow-none"
              >
                {saving
                  ? "Checking the key…"
                  : configured[provider]
                    ? "Update key"
                    : "Wake the crew"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </>
          ) : (
            <div className="hairline rounded-xl bg-white/[0.02] p-3.5">
              <div className="flex items-center justify-between">
                <span className="kicker text-faint">Local daemon</span>
                <button
                  onClick={probe}
                  className="flex items-center gap-1.5 font-mono text-[0.6rem] tracking-[0.12em] text-faint transition-colors hover:text-ink-dim"
                >
                  <RefreshCw className={cn("h-3 w-3", probing && "animate-spin")} />
                  RECHECK
                </button>
              </div>

              {ollama?.ok ? (
                <>
                  <p className="mt-2 flex items-center gap-1.5 text-[0.78rem] text-mint">
                    <Check className="h-3.5 w-3.5" />
                    Ollama is running
                  </p>
                  {pulled.length > 0 ? (
                    <p className="mt-1.5 text-[0.74rem] leading-relaxed text-muted">
                      Pulled: {pulled.join(", ")}
                    </p>
                  ) : (
                    <div className="mt-1.5">
                      <p className="text-[0.74rem] leading-relaxed text-amber-glow">
                        No models pulled yet. Run this in a terminal, then hit
                        recheck:
                      </p>
                      <code className="selectable mt-1.5 block rounded bg-black/40 px-2 py-1.5 font-mono text-[0.7rem] text-ice-200">
                        ollama pull qwen2.5:3b
                      </code>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-2 flex items-start gap-1.5 text-[0.76rem] leading-relaxed text-amber-glow">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {ollama?.error ?? "Checking…"}
                </p>
              )}

              <p className="mt-3 text-[0.72rem] leading-relaxed text-faint">
                Local models are slower and less reliable at multi-step tool use
                than the cloud options — but nothing leaves this machine.
              </p>
            </div>
          )}

          {/* Ollama needs no key, so it needs its own way forward. */}
          {isOllama && (
            <button
              onClick={onDone}
              disabled={!canEnter}
              className="group mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-ice-500 to-vio-500 text-[0.85rem] font-semibold text-void transition-all hover:shadow-[0_10px_36px_-10px_rgba(69,217,248,0.7)] disabled:opacity-40 disabled:shadow-none"
            >
              {canEnter
                ? "Wake the crew"
                : pulled.length === 0
                  ? "Pull a model first"
                  : "Pick a pulled model"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}

          <a
            href={info.keyUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center justify-center gap-1.5 text-[0.76rem] text-faint transition-colors hover:text-ice-300"
          >
            {info.keyUrlLabel}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* ---------- model ---------- */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <label className="kicker text-faint">
              {live && live.length > 0
                ? isOllama
                  ? "Model — pulled on this PC"
                  : "Model — available to your key"
                : "Model"}
            </label>
            {!isOllama && configured[provider] && (
              <button
                onClick={refreshModels}
                className="flex items-center gap-1.5 font-mono text-[0.58rem] tracking-[0.12em] text-faint transition-colors hover:text-ink-dim"
              >
                <RefreshCw className={cn("h-3 w-3", listing && "animate-spin")} />
                REFRESH
              </button>
            )}
          </div>
          <input
            value={modelValue}
            onChange={(e) =>
              runtime.updateSettings({ models: { [provider]: e.target.value } })
            }
            spellCheck={false}
            className={cn(
              "selectable w-full rounded-xl bg-white/[0.03] px-3.5 py-2.5 font-mono text-[0.76rem] text-ink outline-none",
              modelMissing ? "hairline-strong ring-1 ring-amber-glow/50" : "hairline focus:hairline-strong",
            )}
          />

          {modelMissing && (
            <div className="mt-2 rounded-lg border border-amber-glow/25 bg-amber-glow/[0.06] px-3 py-2.5">
              <p className="flex items-start gap-1.5 text-[0.75rem] leading-relaxed text-amber-glow">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong>{modelValue}</strong>{" "}
                  {isOllama
                    ? "isn't pulled, so a request would fail. Pick one below, or pull it first."
                    : "isn't available to your key, so a request would fail. Pick one below."}
                </span>
              </p>
              {isOllama && (
                <code className="selectable mt-2 block rounded bg-black/40 px-2 py-1.5 font-mono text-[0.7rem] text-ice-200">
                  ollama pull {modelValue}
                </code>
              )}
            </div>
          )}

          {listError && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.74rem] leading-relaxed text-faint">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {listError} Showing suggestions instead.
            </p>
          )}

          <div className="mt-2 flex flex-wrap gap-1.5">
            {modelOptions.map((model) => (
              <button
                key={model}
                onClick={() =>
                  runtime.updateSettings({ models: { [provider]: model } })
                }
                className={cn(
                  "rounded-full px-2.5 py-1 font-mono text-[0.58rem] tracking-[0.08em] transition-colors",
                  modelValue === model
                    ? "bg-white/[0.10] text-ink"
                    : "text-faint hover:bg-white/[0.05]",
                )}
              >
                {model}
              </button>
            ))}
          </div>

          {live && live.length > 0 && (
            <p className="mt-2 text-[0.7rem] leading-relaxed text-faint">
              {isOllama ? (
                <>
                  Only models already on this PC are listed. Pull others with{" "}
                  <span className="font-mono">ollama pull &lt;name&gt;</span>,
                  then hit recheck above.
                </>
              ) : (
                <>
                  {live.length} models your key can use, straight from{" "}
                  {info.label}. You can still type any id by hand.
                </>
              )}
            </p>
          )}
        </div>

        {/* ---------- workspace ---------- */}
        <button
          onClick={runtime.pickWorkspace}
          className="hairline mt-6 flex w-full items-center gap-2.5 rounded-xl bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
        >
          <FolderOpen className="h-4 w-4 shrink-0 text-ice-400" />
          <span className="min-w-0 flex-1">
            <span className="block text-[0.76rem] text-ink">Workspace folder</span>
            <span className="block truncate font-mono text-[0.62rem] text-faint">
              {settings?.workspaceRoot}
            </span>
          </span>
          <span className="kicker shrink-0 text-faint">CHANGE</span>
        </button>

        {/* ---------- voice ---------- */}
        <div className="mt-7 border-t border-white/[0.06] pt-6">
          <p className="kicker mb-3 text-ice-400">Voice &amp; language</p>
          <VoiceSettings runtime={runtime} speech={speech} />
        </div>

        <p className="mt-6 text-center text-[0.72rem] leading-relaxed text-faint">
          This release is read-only — agents can read that folder and nothing
          else. They cannot edit, delete, or run anything.
        </p>

        <p className="mt-3 flex items-center justify-center gap-1.5 font-mono text-[0.58rem] tracking-[0.14em] text-faint">
          <Lock className="h-3 w-3" />
          KEYS ENCRYPTED WITH YOUR WINDOWS ACCOUNT
        </p>
      </m.div>
    </div>
  );
}
