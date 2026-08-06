import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { join } from "node:path";
import type {
  AgentId,
  ChatMessage,
  OllamaStatus,
  ProviderId,
  RuntimeEvent,
  SettingsPatch,
  SetupState,
} from "../shared/types";
import {
  HOME,
  clearKey,
  keyStatus,
  readKey,
  readSettings,
  saveKey,
  writeSettings,
} from "./settings";
import { AgentRuntime } from "./agents/runtime";
import { OllamaProvider, listModels, verifyKey } from "./providers";
import { VOICE_PROVIDER, transcribe } from "./transcribe";
import { readVitals } from "./vitals";
import { synthesise } from "./tts";
import { saveNow } from "./store";

let win: BrowserWindow | null = null;

const emit = (event: RuntimeEvent) => {
  win?.webContents.send("nexora:event", event);
};

// Counts every tool the crew has run this session, for the system panel.
let toolCalls = 0;

const runtime = new AgentRuntime(
  (event) => {
    if (event.type === "task:new") toolCalls += 1;
    emit(event);
  },
  readSettings,
  readKey,
);

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: "#05060a",
    titleBarStyle: "hidden",
    // Packaged builds take the icon from the executable; this is only for
    // `npm run dev`, where there is no exe to read it from.
    icon: join(__dirname, "../../build/icon.ico"),
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.on("ready-to-show", () => win?.show());

  // Anything the app tries to open externally goes to the real browser,
  // never a second Electron window with node access.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });

  // Voice input needs the microphone and nothing else. Denying by default
  // means a future dependency can't quietly ask for the camera or geolocation.
  win.webContents.session.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === "media");
  });

  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

function registerIpc() {
  ipcMain.handle("nexora:getSetup", (): SetupState => {
    return { hasKey: keyStatus(), settings: readSettings(), home: HOME };
  });

  ipcMain.handle("nexora:getTranscript", (): ChatMessage[] => runtime.getTranscript());

  ipcMain.handle("nexora:saveKey", async (_e, provider: ProviderId, key: string) => {
    const trimmed = String(key ?? "").trim();
    if (!trimmed) return { ok: false, error: "Paste your API key first." };

    // Verify by using the key, never by guessing its shape — providers change
    // key formats without notice, and a prefix check locks out valid keys.
    const check = await verifyKey(provider, trimmed);
    if (!check.ok && check.error) return { ok: false, error: check.error };

    try {
      saveKey(provider, trimmed);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle("nexora:clearKey", (_e, provider: ProviderId) => {
    clearKey(provider);
    runtime.resetConversations();
  });

  ipcMain.handle("nexora:probeOllama", async (): Promise<OllamaStatus> => {
    return OllamaProvider.probe(readSettings().ollamaUrl);
  });

  // Audio never touches disk — it arrives as base64 WAV, goes straight out,
  // and the key stays here in main.
  ipcMain.handle("nexora:transcribe", async (_e, wavBase64: string) => {
    return transcribe(readKey(VOICE_PROVIDER), wavBase64);
  });

  ipcMain.handle("nexora:saveSettings", (_e, patch: SettingsPatch) => {
    const next = writeSettings(patch);
    // A thread built against one model shouldn't be replayed into another —
    // histories are provider-shaped once tool calls are in them.
    if (patch.provider || patch.models || patch.workspaceRoot) {
      runtime.resetConversations();
    }
    return next;
  });

  ipcMain.handle("nexora:pickWorkspace", async () => {
    if (!win) return null;
    const result = await dialog.showOpenDialog(win, {
      title: "Choose the folder Nexora may read",
      defaultPath: readSettings().workspaceRoot,
      properties: ["openDirectory"],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    const picked = result.filePaths[0];
    writeSettings({ workspaceRoot: picked });
    runtime.resetConversations();
    return picked;
  });

  // Returns as soon as the prompt is queued — the answer arrives over the
  // event stream, so the renderer is never blocked waiting for an agent.
  ipcMain.handle("nexora:send", (_e, prompt: string, agentId?: AgentId) => {
    try {
      runtime.send(prompt, agentId);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  // Model ids come from the provider, never from a list kept here — a
  // hardcoded suggestion eventually points at something that 404s.
  ipcMain.handle("nexora:listModels", async (_e, provider: ProviderId) => {
    return listModels(provider, readKey(provider), readSettings().ollamaUrl);
  });

  ipcMain.handle("nexora:synthesise", async (_e, text: string, voice: string) => {
    return synthesise(readKey(VOICE_PROVIDER), text, voice);
  });

  ipcMain.handle("nexora:getVitals", () => readVitals(toolCalls));

  ipcMain.handle("nexora:approval", (_e, id: string, allowed: boolean) => {
    runtime.resolveApproval(id, allowed);
  });

  ipcMain.handle("nexora:cancel", () => runtime.cancel());
  ipcMain.handle("nexora:reset", () => runtime.resetConversations());

  ipcMain.on("window:minimize", () => win?.minimize());
  ipcMain.on("window:maximize", () => {
    if (!win) return;
    win.isMaximized() ? win.unmaximize() : win.maximize();
  });
  ipcMain.on("window:close", () => win?.close());
}

/* ------------------------------------------------------------------ */

// A second instance would fight over the settings file and the window.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    registerIpc();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  // The save is debounced, so quitting straight after a reply would otherwise
  // lose it. Flush synchronously while the app is still alive.
  app.on("before-quit", () => saveNow());

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
