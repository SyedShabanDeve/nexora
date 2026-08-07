import { useState } from "react";
import { ArrowRight, Check, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { OllamaProvider, verifyKey, type ProviderId } from "@/lib/providers";
import { saveKey } from "@/lib/storage";
import { LogoMark, Wordmark } from "./Logo";

/**
 * First launch. One screen: pick an engine, paste a key, in.
 *
 * Gemini leads because it is free and needs no card, which is the difference
 * between "I'll try this" and "I'll come back when I have a Visa" in most of
 * the world.
 */

type Choice = {
  id: ProviderId;
  name: string;
  cost: string;
  detail: string;
  keyUrl?: string;
  keyHint?: string;
};

const CHOICES: Choice[] = [
  {
    id: "gemini",
    name: "Gemini",
    cost: "Free · no card",
    detail:
      "Google's free tier. Also powers the microphone and the voice, so pick this one if you want to talk rather than type.",
    keyUrl: "https://aistudio.google.com/api-keys",
    keyHint: "Sign in with Google, press Create API key, copy it here.",
  },
  {
    id: "anthropic",
    name: "Claude",
    cost: "Paid",
    detail: "Noticeably better at longer, more involved answers. Needs a card.",
    keyUrl: "https://console.anthropic.com/settings/keys",
    keyHint: "Console → API keys → Create key.",
  },
  {
    id: "ollama",
    name: "Your own PC",
    cost: "Free · offline",
    detail:
      "Talks to Ollama running on your computer over Wi-Fi. Nothing leaves the house, and it costs nothing — but the PC has to be on.",
  },
];

export default function SetupScreen({
  onDone,
  initialProvider = "gemini",
}: {
  onDone: (provider: ProviderId, ollamaUrl?: string) => void;
  initialProvider?: ProviderId;
}) {
  const [provider, setProvider] = useState<ProviderId>(initialProvider);
  const [key, setKey] = useState("");
  const [url, setUrl] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choice = CHOICES.find((c) => c.id === provider)!;
  const isOllama = provider === "ollama";

  async function submit() {
    setError(null);

    if (isOllama) {
      const trimmed = url.trim();
      if (!trimmed) {
        setError("Enter your PC's address, e.g. http://192.168.1.5:11434");
        return;
      }
      const normalised = /^https?:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;
      setChecking(true);
      const probe = await OllamaProvider.probe(normalised);
      setChecking(false);
      if (!probe.ok) {
        setError(probe.error ?? "Couldn't reach that address.");
        return;
      }
      onDone(provider, normalised);
      return;
    }

    const trimmed = key.trim();
    if (!trimmed) {
      setError("Paste your API key first.");
      return;
    }

    setChecking(true);
    // Verified by using it, never by checking its shape — key formats change
    // without notice and a prefix check eventually locks out a valid key.
    const result = await verifyKey(provider, trimmed);
    if (!result.ok) {
      setChecking(false);
      setError(result.error ?? "That key didn't work.");
      return;
    }

    await saveKey(provider, trimmed);
    setChecking(false);
    onDone(provider);
  }

  return (
    <div className="pad-top pad-bottom flex h-full flex-col overflow-y-auto bg-void px-6">
      <div className="flex flex-1 flex-col justify-center py-10">
        <div className="mb-8">
          <LogoMark className="h-11 w-11" />
          <Wordmark className="mt-4 block" />
          <h1 className="mt-3 font-display text-[1.6rem] leading-tight font-bold text-ink">
            Four agents, in your pocket.
          </h1>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">
            Pick an engine and paste a key. No account, no sign-up, nothing to
            pay us — ever.
          </p>
        </div>

        {/* engine picker */}
        <div className="space-y-2">
          {CHOICES.map((c) => {
            const active = c.id === provider;
            return (
              <button
                key={c.id}
                onClick={() => {
                  setProvider(c.id);
                  setError(null);
                }}
                className={`w-full rounded-2xl px-4 py-3.5 text-left transition-colors ${
                  active
                    ? "bg-ice-500/10 hairline-strong"
                    : "hairline bg-white/[0.02] active:bg-white/[0.05]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[0.95rem] font-semibold ${
                      active ? "text-ice-200" : "text-ink"
                    }`}
                  >
                    {c.name}
                  </span>
                  <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[0.58rem] tracking-wider text-faint uppercase">
                    {c.cost}
                  </span>
                  {active && <Check className="ml-auto h-4 w-4 text-ice-400" />}
                </div>
                <p className="mt-1 text-[0.78rem] leading-relaxed text-muted">{c.detail}</p>
              </button>
            );
          })}
        </div>

        {/* credential */}
        <div className="mt-6">
          {isOllama ? (
            <>
              <label className="kicker mb-2 block text-faint">Your PC's address</label>
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="http://192.168.1.5:11434"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="hairline w-full rounded-xl bg-white/[0.03] px-4 py-3.5 font-mono text-[0.82rem] text-ink placeholder:text-faint focus:outline-none focus:hairline-strong"
              />
              <p className="mt-2 text-[0.74rem] leading-relaxed text-faint">
                Start Ollama with{" "}
                <span className="font-mono text-ink-dim">OLLAMA_HOST=0.0.0.0 ollama serve</span> so
                it accepts connections from your phone, and make sure both are
                on the same Wi-Fi.
              </p>
            </>
          ) : (
            <>
              <label className="kicker mb-2 block text-faint">{choice.name} API key</label>
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="Paste your key"
                type="password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="hairline w-full rounded-xl bg-white/[0.03] px-4 py-3.5 font-mono text-[0.82rem] text-ink placeholder:text-faint focus:outline-none focus:hairline-strong"
              />
              {choice.keyUrl && (
                <a
                  href={choice.keyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 flex items-center gap-1.5 text-[0.78rem] text-ice-400"
                >
                  Get a key
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {choice.keyHint && (
                <p className="mt-1.5 text-[0.74rem] leading-relaxed text-faint">{choice.keyHint}</p>
              )}
            </>
          )}

          {error && (
            <p className="mt-3 rounded-lg border border-red-500/25 bg-red-500/[0.07] px-3 py-2 text-[0.78rem] leading-relaxed text-red-300">
              {error}
            </p>
          )}
        </div>

        <button
          onClick={() => void submit()}
          disabled={checking}
          className="mt-6 flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-ice-500 to-vio-500 font-semibold text-void disabled:opacity-60"
        >
          {checking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking…
            </>
          ) : (
            <>
              Start
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <div className="mt-6 flex gap-2.5 rounded-xl bg-white/[0.02] px-3.5 py-3 hairline">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
          <p className="text-[0.74rem] leading-relaxed text-muted">
            Your key is stored on this phone, in Nexora's private app storage,
            and is sent only to {isOllama ? "your own PC" : choice.name}. It
            never reaches us — there is no server in between. Android's app
            sandbox is what protects it, so keep a screen lock on.
          </p>
        </div>
      </div>
    </div>
  );
}
