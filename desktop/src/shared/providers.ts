import type { ProviderId } from "./types";

/**
 * Provider presentation data. Lives in shared/ so the setup screen and the
 * session panel describe providers exactly the way the main process does.
 *
 * Model lists are suggestions, never a whitelist — every picker also accepts
 * a typed model id, so a stale entry here can't block anyone.
 */
export type ProviderInfo = {
  id: ProviderId;
  label: string;
  tagline: string;
  cost: string;
  needsKey: boolean;
  needsCard: boolean;
  keyHint: string;
  keyUrl: string;
  keyUrlLabel: string;
  hue: string;
  models: string[];
};

export const PROVIDER_INFO: Record<ProviderId, ProviderInfo> = {
  gemini: {
    id: "gemini",
    label: "Gemini",
    tagline: "Free tier, no card. The easiest way to start.",
    cost: "FREE TIER",
    needsKey: true,
    needsCard: false,
    keyHint: "Paste your Google AI Studio key",
    keyUrl: "https://aistudio.google.com/api-keys",
    keyUrlLabel: "Get a free key from Google AI Studio",
    hue: "#5df2c0",
    models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
  },
  anthropic: {
    id: "anthropic",
    label: "Claude",
    tagline: "Strongest reasoning and tool use. Needs a card.",
    cost: "PAID",
    needsKey: true,
    needsCard: true,
    keyHint: "sk-ant-…",
    keyUrl: "https://console.anthropic.com/settings/keys",
    keyUrlLabel: "Get a key from the Anthropic Console",
    hue: "#45d9f8",
    models: ["claude-opus-5", "claude-sonnet-5", "claude-haiku-4-5"],
  },
  ollama: {
    id: "ollama",
    label: "Ollama",
    tagline: "Runs entirely on this PC. Free forever, works offline.",
    cost: "FREE · LOCAL",
    needsKey: false,
    needsCard: false,
    keyHint: "",
    keyUrl: "https://ollama.com/download",
    keyUrlLabel: "Download Ollama",
    hue: "#9c8dff",
    models: ["qwen2.5:7b", "llama3.1:8b", "qwen2.5:3b", "mistral-nemo"],
  },
};

export const PROVIDER_ORDER: ProviderId[] = ["gemini", "anthropic", "ollama"];
