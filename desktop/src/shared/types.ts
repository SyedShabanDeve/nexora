/**
 * The contract between the main process (agent runtime) and the renderer (UI).
 * Both sides import from here so a change to an event shape breaks the build
 * rather than silently desyncing the two halves of the app.
 */

export type AgentId = "aria" | "kai" | "vera" | "orion";

export type AgentStatus = "offline" | "idle" | "thinking" | "working" | "reporting";

export type AgentMeta = {
  id: AgentId;
  name: string;
  role: string;
  blurb: string;
  hue: string;
  /** Where this agent sits on the town floor, in 0–100 percentages. */
  desk: { x: number; y: number };
};

/* ------------------------------------------------------------------ */
/* Chat                                                                */
/* ------------------------------------------------------------------ */

export type ChatRole = "user" | "agent" | "system";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  agentId?: AgentId;
  text: string;
  /** Summarized reasoning, when the model chose to think. */
  thinking?: string;
  createdAt: number;
  streaming?: boolean;
  error?: boolean;
};

/* ------------------------------------------------------------------ */
/* Tasks                                                               */
/* ------------------------------------------------------------------ */

export type TaskState = "queued" | "running" | "done" | "failed";

export type TaskItem = {
  id: string;
  agentId: AgentId;
  label: string;
  detail?: string;
  state: TaskState;
  startedAt: number;
  endedAt?: number;
};

/* ------------------------------------------------------------------ */
/* Streamed runtime events (main → renderer)                           */
/* ------------------------------------------------------------------ */

export type RuntimeEvent =
  | { type: "run:start"; runId: string; agentId: AgentId; messageId: string }
  | { type: "agent:status"; agentId: AgentId; status: AgentStatus }
  /** How many prompts are waiting behind the one this agent is running. */
  | { type: "agent:queue"; agentId: AgentId; depth: number }
  | { type: "message:delta"; messageId: string; delta: string }
  | { type: "message:thinking"; messageId: string; delta: string }
  | { type: "message:done"; messageId: string }
  | { type: "task:new"; task: TaskItem }
  | { type: "task:update"; id: string; state: TaskState; detail?: string }
  | { type: "approval:request"; request: ApprovalRequest }
  | { type: "approval:resolved"; id: string }
  | { type: "run:end"; runId: string; agentId: AgentId }
  | { type: "run:error"; runId: string; agentId: AgentId; message: string };

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export type ProviderId = "anthropic" | "gemini" | "ollama";

export type Settings = {
  /** Absolute path the read-only tools are confined to. */
  workspaceRoot: string;
  provider: ProviderId;
  /** Chosen model per provider, so switching back and forth is lossless. */
  models: Record<ProviderId, string>;
  effort: "low" | "medium" | "high";
  ollamaUrl: string;

  /** Language the crew replies in, and the voice they are read out in. */
  language: Language;
  voiceGender: VoiceGender;
  /**
   * A specific installed voice, chosen by the user. Overrides the automatic
   * language+gender pick, because what Windows has installed varies wildly
   * and no heuristic beats letting someone hear them and choose.
   */
  voiceURI: string | null;
  /** Agents read their replies aloud. */
  speakReplies: boolean;
  /**
   * "cloud" uses Gemini speech — natively multilingual, so Urdu actually
   * sounds Urdu. "system" uses Windows voices: instant and offline, but only
   * for languages installed on the machine.
   */
  voiceEngine: VoiceEngine;
  /** Gemini prebuilt voice name, e.g. "Kore". */
  cloudVoice: string;
  /** Open the live voice channel as soon as the app starts. */
  autoLive: boolean;
};

export type Language = "en" | "ur" | "auto";
export type VoiceGender = "female" | "male";
export type VoiceEngine = "cloud" | "system";

export type TtsResult =
  | { ok: true; wavBase64: string }
  | { ok: false; error: string; fallback: boolean };

export type SetupState = {
  /** Ollama reports true here — it needs no credential. */
  hasKey: Record<ProviderId, boolean>;
  settings: Settings;
  home: string;
};

/**
 * A settings update. `models` is partial here — callers change one provider's
 * model at a time, and the main process merges rather than replaces.
 */
export type SettingsPatch = Partial<Omit<Settings, "models">> & {
  models?: Partial<Record<ProviderId, string>>;
};

export type OllamaStatus = {
  ok: boolean;
  models: string[];
  error?: string;
};

export type TranscribeResult = { ok: true; text: string } | { ok: false; error: string };

/* ------------------------------------------------------------------ */
/* Approval — the gate in front of anything that changes the machine    */
/* ------------------------------------------------------------------ */

export type ApprovalRequest = {
  id: string;
  agentId: AgentId;
  /** What the agent wants to do, e.g. "Delete folder and contents". */
  action: string;
  /** What it wants to do it to — a path, or the command itself. */
  target: string;
  detail?: string;
  /** high = destructive or irreversible; the UI leans on this. */
  danger: "low" | "high";
};

export type ModelList = { ok: true; models: string[] } | { ok: false; error: string };

export type Vitals = {
  cpu: number;
  memUsedGb: number;
  memTotalGb: number;
  memPercent: number;
  cores: number;
  cpuModel: string;
  platform: string;
  host: string;
  uptimeMs: number;
  toolCalls: number;
};

/* ------------------------------------------------------------------ */
/* Preload bridge                                                      */
/* ------------------------------------------------------------------ */

export type NexoraBridge = {
  getSetup(): Promise<SetupState>;
  /** The saved conversation, so a restart doesn't look like a fresh install. */
  getTranscript(): Promise<ChatMessage[]>;
  saveKey(provider: ProviderId, key: string): Promise<{ ok: boolean; error?: string }>;
  clearKey(provider: ProviderId): Promise<void>;
  saveSettings(patch: SettingsPatch): Promise<Settings>;
  pickWorkspace(): Promise<string | null>;
  probeOllama(): Promise<OllamaStatus>;
  transcribe(wavBase64: string): Promise<TranscribeResult>;
  getVitals(): Promise<Vitals>;
  listModels(provider: ProviderId): Promise<ModelList>;
  synthesise(text: string, voice: string): Promise<TtsResult>;
  respondToApproval(id: string, allowed: boolean): Promise<void>;

  send(prompt: string, agentId?: AgentId): Promise<{ ok: boolean; error?: string }>;
  cancel(): Promise<void>;
  reset(): Promise<void>;

  onEvent(handler: (event: RuntimeEvent) => void): () => void;

  window: {
    minimize(): void;
    maximize(): void;
    close(): void;
  };
};
