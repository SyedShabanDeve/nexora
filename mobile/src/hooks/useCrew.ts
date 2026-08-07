import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentId } from "@shared/types";
import { PERSONAS } from "@/lib/personas";
import { route } from "@/lib/router";
import { buildSystem } from "@/lib/language";
import { ProviderError, createProvider, type ProviderId } from "@/lib/providers";
import {
  DEFAULT_SETTINGS,
  emptySession,
  clearSession,
  keyStatus,
  loadSession,
  loadSettings,
  readKey,
  saveSession,
  saveSessionNow,
  saveSettings,
  type Session,
  type Settings,
  type SettingsPatch,
  type StoredMessage,
} from "@/lib/storage";

/**
 * The whole app's state in one place.
 *
 * Small enough that a store library would be more ceremony than it saves, and
 * keeping it here means the flow — send, stream, persist — reads top to
 * bottom in a single file.
 */

let seq = 0;
const newId = () => `${Date.now().toString(36)}-${++seq}`;

export function useCrew() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hasKey, setHasKey] = useState<Record<ProviderId, boolean>>({
    gemini: false,
    anthropic: false,
    ollama: true,
  });
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [activeAgent, setActiveAgent] = useState<AgentId | null>(null);
  /** Null means "let the router decide"; set means the user pinned someone. */
  const [pinned, setPinned] = useState<AgentId | null>(null);

  const session = useRef<Session>(emptySession());
  const aborter = useRef<AbortController | null>(null);

  /** Deltas arrive faster than React should re-render; buffered per frame. */
  const buffer = useRef(new Map<string, string>());
  const frame = useRef<number | null>(null);

  const flush = useCallback(() => {
    frame.current = null;
    const pending = buffer.current;
    if (pending.size === 0) return;
    const snapshot = new Map(pending);
    pending.clear();

    setMessages((prev) =>
      prev.map((m) => {
        const add = snapshot.get(m.id);
        return add ? { ...m, text: m.text + add } : m;
      }),
    );
  }, []);

  const queueDelta = useCallback(
    (id: string, delta: string) => {
      buffer.current.set(id, (buffer.current.get(id) ?? "") + delta);
      if (frame.current === null) frame.current = requestAnimationFrame(flush);
    },
    [flush],
  );

  /* ---------------- boot ---------------- */

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [loadedSettings, loadedSession, keys] = await Promise.all([
        loadSettings(),
        loadSession(),
        keyStatus(),
      ]);
      if (cancelled) return;
      session.current = loadedSession;
      setSettings(loadedSettings);
      setMessages(loadedSession.transcript);
      setHasKey(keys);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  /* ---------------- persistence ---------------- */

  const persist = useCallback((transcript: StoredMessage[]) => {
    session.current = { ...session.current, transcript };
    saveSession(session.current);
  }, []);

  const record = useCallback(
    (message: StoredMessage) => {
      setMessages((prev) => {
        const next = [...prev, message];
        persist(next);
        return next;
      });
    },
    [persist],
  );

  /* ---------------- sending ---------------- */

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;

      const agentId = route(text, pinned ?? undefined);
      const persona = PERSONAS[agentId];
      const messageId = newId();

      record({ id: newId(), role: "user", text, createdAt: Date.now() });
      setBusy(true);
      setActiveAgent(agentId);
      setMessages((prev) => [
        ...prev,
        { id: messageId, role: "agent", agentId, text: "", createdAt: Date.now() },
      ]);

      const history = session.current.histories[agentId];
      history.push({ role: "user", text });

      aborter.current = new AbortController();
      let reply = "";

      try {
        const key = await readKey(settings.provider);
        const provider = createProvider(settings.provider, {
          apiKey: key,
          ollamaUrl: settings.ollamaUrl,
        });

        await provider.run({
          system: buildSystem(persona.system, settings.language),
          history,
          model: settings.models[settings.provider],
          signal: aborter.current.signal,
          onText: (delta) => {
            reply += delta;
            queueDelta(messageId, delta);
          },
        });

        flush();
        history.push({ role: "assistant", text: reply });

        setMessages((prev) => {
          const next = prev.map((m) => (m.id === messageId ? { ...m, text: reply } : m));
          persist(next);
          return next;
        });

        return reply;
      } catch (err) {
        flush();
        // Roll the thread back so the next send starts from a valid shape —
        // a dangling user turn makes every subsequent call fail too.
        while (history.length > 0 && history[history.length - 1].role !== "assistant") {
          history.pop();
        }

        const message =
          err instanceof ProviderError
            ? err.message
            : err instanceof Error
              ? err.message
              : String(err);

        setMessages((prev) => {
          // Drop the empty bubble rather than leaving a blank reply on screen.
          const next = prev
            .filter((m) => !(m.id === messageId && !m.text))
            .concat({
              id: newId(),
              role: "system",
              agentId,
              text: message,
              createdAt: Date.now(),
              error: true,
            });
          persist(next);
          return next;
        });
        return null;
      } finally {
        setBusy(false);
        setActiveAgent(null);
        aborter.current = null;
      }
    },
    [busy, pinned, settings, record, persist, queueDelta, flush],
  );

  const stop = useCallback(() => {
    aborter.current?.abort();
  }, []);

  /* ---------------- settings ---------------- */

  const updateSettings = useCallback(
    async (patch: SettingsPatch) => {
      const next: Settings = {
        ...settings,
        ...patch,
        models: { ...settings.models, ...(patch.models ?? {}) },
      };
      setSettings(next);
      await saveSettings(next);

      // A thread built against one model can't be replayed into another, so
      // switching provider or model starts everyone fresh. Say so rather than
      // leaving a conversation on screen the crew no longer remembers.
      if (patch.provider || patch.models) {
        session.current = emptySession();
        await clearSession();
        setMessages([
          {
            id: newId(),
            role: "system",
            text: "Engine changed — the crew starts fresh. Their memory can't carry across models.",
            createdAt: Date.now(),
          },
        ]);
      }
    },
    [settings],
  );

  const refreshKeys = useCallback(async () => {
    setHasKey(await keyStatus());
  }, []);

  const clearChat = useCallback(async () => {
    session.current = emptySession();
    await clearSession();
    setMessages([]);
  }, []);

  /* ---------------- lifecycle ---------------- */

  useEffect(() => {
    // Android can kill a backgrounded app without warning, and the write is
    // debounced, so flush on the way out.
    const onHide = () => {
      if (document.visibilityState === "hidden") void saveSessionNow();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const configured = hasKey[settings.provider] === true &&
    (settings.provider !== "ollama" || settings.ollamaUrl.length > 0);

  return {
    ready,
    configured,
    settings,
    hasKey,
    messages,
    busy,
    activeAgent,
    pinned,
    setPinned,
    send,
    stop,
    updateSettings,
    refreshKeys,
    clearChat,
  };
}

export type Crew = ReturnType<typeof useCrew>;
