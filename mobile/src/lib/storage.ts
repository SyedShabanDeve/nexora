import { Preferences } from "@capacitor/preferences";
import type { AgentId } from "@shared/types";
import type { ProviderId, Turn } from "./providers";

/**
 * Everything the app keeps on the device.
 *
 * Capacitor Preferences maps to Android SharedPreferences, which lives inside
 * the app's private sandbox — other apps cannot read it without root. That is
 * the honest limit of what a BYO-key mobile app can offer: unlike the desktop
 * build there is no `safeStorage` and no OS keychain here, so the key is
 * protected by the sandbox rather than by encryption. The setup screen says
 * so rather than implying more.
 *
 * Nothing here is ever sent anywhere. There is no account and no server.
 */

const KEY_PREFIX = "nexora.key.";
const SETTINGS_KEY = "nexora.settings";
const SESSION_KEY = "nexora.session";

export type Language = "auto" | "en" | "ur";
export type VoiceGender = "female" | "male";

export type Settings = {
  provider: ProviderId;
  /** Model per provider, so switching back and forth is lossless. */
  models: Record<ProviderId, string>;
  ollamaUrl: string;
  language: Language;
  voiceGender: VoiceGender;
  cloudVoice: string;
  /** Read replies aloud without being asked. */
  speakReplies: boolean;
  /** Keep the mic open after a reply, so it's a conversation not a walkie-talkie. */
  handsFree: boolean;
};

/**
 * A settings update. `models` is partial here — callers change one provider's
 * model at a time, and the merge fills in the rest.
 */
export type SettingsPatch = Partial<Omit<Settings, "models">> & {
  models?: Partial<Record<ProviderId, string>>;
};

export const DEFAULT_SETTINGS: Settings = {
  provider: "gemini",
  models: {
    gemini: "gemini-2.5-flash",
    anthropic: "claude-opus-5",
    ollama: "qwen2.5:7b",
  },
  // The PC's LAN address goes here. Left blank rather than guessed, because
  // a wrong default produces a confusing timeout instead of a clear prompt.
  ollamaUrl: "",
  language: "auto",
  voiceGender: "female",
  cloudVoice: "Kore",
  speakReplies: true,
  handsFree: true,
};

export async function loadSettings(): Promise<Settings> {
  try {
    const { value } = await Preferences.get({ key: SETTINGS_KEY });
    if (!value) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(value) as Partial<Settings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // Merged rather than replaced so a settings file written by an older
      // version doesn't drop a provider added since.
      models: { ...DEFAULT_SETTINGS.models, ...(parsed.models ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(settings) });
}

/* ------------------------------------------------------------------ */
/* Keys                                                                */
/* ------------------------------------------------------------------ */

export async function readKey(provider: ProviderId): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEY_PREFIX + provider });
  return value || null;
}

export async function saveKey(provider: ProviderId, key: string): Promise<void> {
  await Preferences.set({ key: KEY_PREFIX + provider, value: key });
}

export async function clearKey(provider: ProviderId): Promise<void> {
  await Preferences.remove({ key: KEY_PREFIX + provider });
}

export async function keyStatus(): Promise<Record<ProviderId, boolean>> {
  const [gemini, anthropic] = await Promise.all([readKey("gemini"), readKey("anthropic")]);
  return {
    gemini: Boolean(gemini),
    anthropic: Boolean(anthropic),
    // Ollama needs no credential — an address is enough.
    ollama: true,
  };
}

/* ------------------------------------------------------------------ */
/* Conversation                                                        */
/* ------------------------------------------------------------------ */

export type StoredMessage = {
  id: string;
  role: "user" | "agent" | "system";
  agentId?: AgentId;
  text: string;
  createdAt: number;
  error?: boolean;
};

export type Session = {
  version: 1;
  histories: Record<AgentId, Turn[]>;
  transcript: StoredMessage[];
};

const AGENT_IDS: AgentId[] = ["aria", "kai", "vera", "orion"];

const emptyHistories = (): Record<AgentId, Turn[]> => ({
  aria: [],
  kai: [],
  vera: [],
  orion: [],
});

/**
 * A factory, not a constant. Agent histories are appended to in place while a
 * turn runs, so handing out one shared object means "clear the conversation"
 * would seed the next session from the previous one's leftovers.
 */
export const emptySession = (): Session => ({
  version: 1,
  histories: emptyHistories(),
  transcript: [],
});

/** Bounded so a long-running install can't grow storage without limit. */
const MAX_TURNS_PER_AGENT = 80;
const MAX_TRANSCRIPT = 250;

export async function loadSession(): Promise<Session> {
  try {
    const { value } = await Preferences.get({ key: SESSION_KEY });
    if (!value) return emptySession();
    const parsed = JSON.parse(value) as Partial<Session>;
    if (parsed.version !== 1) return emptySession();
    return {
      version: 1,
      histories: { ...emptyHistories(), ...(parsed.histories ?? {}) },
      transcript: Array.isArray(parsed.transcript) ? parsed.transcript : [],
    };
  } catch {
    // A corrupt file is not worth surfacing — starting fresh is what the
    // user would do anyway.
    return emptySession();
  }
}

let pending: ReturnType<typeof setTimeout> | null = null;
let queued: Session | null = null;

async function flush() {
  pending = null;
  const session = queued;
  queued = null;
  if (!session) return;
  try {
    await Preferences.set({ key: SESSION_KEY, value: JSON.stringify(session) });
  } catch {
    /* storage full — losing history is not worth crashing over */
  }
}

/** Debounced: a burst of streamed tokens shouldn't mean a burst of writes. */
export function saveSession(session: Session): void {
  const histories = emptyHistories();
  for (const id of AGENT_IDS) {
    histories[id] = (session.histories[id] ?? []).slice(-MAX_TURNS_PER_AGENT);
  }
  queued = {
    version: 1,
    histories,
    transcript: session.transcript.slice(-MAX_TRANSCRIPT),
  };

  if (pending) clearTimeout(pending);
  pending = setTimeout(() => void flush(), 600);
}

/** Writes immediately — used when the app goes to the background. */
export async function saveSessionNow(): Promise<void> {
  if (pending) clearTimeout(pending);
  await flush();
}

export async function clearSession(): Promise<void> {
  queued = null;
  if (pending) clearTimeout(pending);
  pending = null;
  await Preferences.remove({ key: SESSION_KEY });
}
