import { app, safeStorage } from "electron";
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import type { ProviderId, Settings, SettingsPatch } from "../shared/types";

const dir = () => app.getPath("userData");
const settingsPath = () => join(dir(), "settings.json");
const keyPath = (provider: ProviderId) => join(dir(), `provider-${provider}.key`);

const DEFAULTS: Settings = {
  workspaceRoot: join(homedir(), "Documents"),
  provider: "gemini",
  models: {
    anthropic: "claude-opus-5",
    gemini: "gemini-2.5-flash",
    ollama: "qwen2.5:7b",
  },
  effort: "medium",
  ollamaUrl: "http://127.0.0.1:11434",
  language: "auto",
  voiceGender: "female",
  voiceURI: null,
  speakReplies: true,
  voiceEngine: "cloud",
  cloudVoice: "Kore",
  autoLive: false,
};

let cache: Settings | null = null;

function ensureDir() {
  const d = dir();
  if (!existsSync(d)) mkdirSync(d, { recursive: true });
}

export function readSettings(): Settings {
  if (cache) return cache;
  try {
    const stored = JSON.parse(readFileSync(settingsPath(), "utf8")) as Partial<Settings>;
    cache = {
      ...DEFAULTS,
      ...stored,
      // Merge model maps so a config written before a provider existed still
      // gets that provider's default rather than undefined.
      models: { ...DEFAULTS.models, ...(stored.models ?? {}) },
    };
  } catch {
    cache = { ...DEFAULTS, models: { ...DEFAULTS.models } };
  }
  return cache;
}

export function writeSettings(patch: SettingsPatch): Settings {
  ensureDir();
  const current = readSettings();
  const next: Settings = {
    ...current,
    ...patch,
    models: { ...current.models, ...(patch.models ?? {}) },
  };
  writeFileSync(settingsPath(), JSON.stringify(next, null, 2), "utf8");
  cache = next;
  return next;
}

/* ------------------------------------------------------------------ */
/* API keys — encrypted at rest by the OS keychain, one file per provider */
/* ------------------------------------------------------------------ */

/**
 * Keys never leave the main process and are never sent to the renderer.
 * safeStorage binds the ciphertext to the OS user account, so copying the
 * file to another machine yields nothing.
 */
export function saveKey(provider: ProviderId, plain: string): void {
  ensureDir();
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("OS encryption is unavailable, so the key cannot be stored safely.");
  }
  writeFileSync(keyPath(provider), safeStorage.encryptString(plain));
}

export function readKey(provider: ProviderId): string | null {
  try {
    const path = keyPath(provider);
    if (!existsSync(path)) return null;
    return safeStorage.decryptString(readFileSync(path));
  } catch {
    return null;
  }
}

export function hasKey(provider: ProviderId): boolean {
  return existsSync(keyPath(provider));
}

export function clearKey(provider: ProviderId): void {
  try {
    rmSync(keyPath(provider), { force: true });
  } catch {
    /* already gone */
  }
}

/** Ollama runs locally, so it counts as configured with no credential. */
export function keyStatus(): Record<ProviderId, boolean> {
  return {
    anthropic: hasKey("anthropic"),
    gemini: hasKey("gemini"),
    ollama: true,
  };
}

export const HOME = homedir();
