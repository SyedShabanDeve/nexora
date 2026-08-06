import { contextBridge, ipcRenderer } from "electron";
import type {
  AgentId,
  NexoraBridge,
  ProviderId,
  RuntimeEvent,
  SettingsPatch,
} from "../shared/types";

/**
 * The only surface the renderer gets. No ipcRenderer, no node, no API key —
 * a compromised renderer can call these methods and nothing else.
 */
const bridge: NexoraBridge = {
  getSetup: () => ipcRenderer.invoke("nexora:getSetup"),
  getTranscript: () => ipcRenderer.invoke("nexora:getTranscript"),
  saveKey: (provider: ProviderId, key: string) =>
    ipcRenderer.invoke("nexora:saveKey", provider, key),
  clearKey: (provider: ProviderId) => ipcRenderer.invoke("nexora:clearKey", provider),
  saveSettings: (patch: SettingsPatch) =>
    ipcRenderer.invoke("nexora:saveSettings", patch),
  pickWorkspace: () => ipcRenderer.invoke("nexora:pickWorkspace"),
  probeOllama: () => ipcRenderer.invoke("nexora:probeOllama"),
  transcribe: (wavBase64: string) => ipcRenderer.invoke("nexora:transcribe", wavBase64),
  getVitals: () => ipcRenderer.invoke("nexora:getVitals"),
  synthesise: (text: string, voice: string) =>
    ipcRenderer.invoke("nexora:synthesise", text, voice),
  listModels: (provider: ProviderId) => ipcRenderer.invoke("nexora:listModels", provider),
  respondToApproval: (id: string, allowed: boolean) =>
    ipcRenderer.invoke("nexora:approval", id, allowed),

  send: (prompt: string, agentId?: AgentId) =>
    ipcRenderer.invoke("nexora:send", prompt, agentId),
  cancel: () => ipcRenderer.invoke("nexora:cancel"),
  reset: () => ipcRenderer.invoke("nexora:reset"),

  onEvent: (handler: (event: RuntimeEvent) => void) => {
    const listener = (_e: unknown, event: RuntimeEvent) => handler(event);
    ipcRenderer.on("nexora:event", listener);
    return () => ipcRenderer.off("nexora:event", listener);
  },

  window: {
    minimize: () => ipcRenderer.send("window:minimize"),
    maximize: () => ipcRenderer.send("window:maximize"),
    close: () => ipcRenderer.send("window:close"),
  },
};

contextBridge.exposeInMainWorld("nexora", bridge);
