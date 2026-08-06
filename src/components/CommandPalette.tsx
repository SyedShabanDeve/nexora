import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowRight,
  AudioLines,
  Command as CommandIcon,
  Download,
  HelpCircle,
  LayoutGrid,
  Mail,
  Scale,
  Search,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { openDownload } from "@/lib/download";
import { openLegal } from "@/lib/legal";
import { BRAND } from "@/lib/content";

type Cmd = {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  run: () => void;
};

function goTo(hash: string) {
  const el = document.querySelector(hash);
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Ctrl/⌘+K navigator. On a page about a machine you talk to, a keyboard
 * command surface is the interaction people reach for first.
 */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Cmd[]>(
    () => [
      { id: "download", label: "Download Nexora", hint: "Installer & requirements", icon: Download, run: openDownload },
      { id: "command-center", label: "Command Center", hint: "See the interface", icon: LayoutGrid, run: () => goTo("#command-center") },
      { id: "agent-town", label: "Agent Town", hint: "Meet the crew", icon: Users, run: () => goTo("#agent-town") },
      { id: "voice", label: "Voice", hint: "How it listens", icon: AudioLines, run: () => goTo("#voice") },
      { id: "features", label: "Capabilities", hint: "What it can do", icon: Sparkles, run: () => goTo("#features") },
      { id: "faq", label: "FAQ", hint: "Straight answers", icon: HelpCircle, run: () => goTo("#faq") },
      { id: "terms", label: "Terms & Conditions", hint: "Legal", icon: Scale, run: () => openLegal("terms") },
      { id: "privacy", label: "Privacy Policy", hint: "Legal", icon: Scale, run: () => openLegal("privacy") },
      { id: "licence", label: "Licence", hint: "Legal", icon: Scale, run: () => openLegal("licence") },
      {
        id: "contact",
        label: "Contact us",
        hint: BRAND.email,
        icon: Mail,
        run: () => {
          window.location.href = `mailto:${BRAND.email}`;
        },
      },
    ],
    [],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q),
    );
  }, [commands, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (!open) return;
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setCursor((c) => (c + 1) % Math.max(results.length, 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setCursor((c) => (c - 1 + results.length) % Math.max(results.length, 1));
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const cmd = results[cursor];
        if (cmd) {
          setOpen(false);
          cmd.run();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, cursor]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setCursor(0);
    // Autofocus has to wait for the enter animation to mount the input.
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => setCursor(0), [query]);

  return (
    <>
      {/* discoverability hint */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="glass hairline fixed right-5 bottom-5 z-40 hidden cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 font-mono text-[0.62rem] tracking-[0.14em] text-ink-dim transition-colors hover:text-ink lg:flex"
      >
        <CommandIcon className="h-3 w-3" />
        K
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] flex items-start justify-center bg-void/80 px-4 pt-[16vh] backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
          >
            <m.div
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="hairline w-full max-w-lg overflow-hidden rounded-2xl bg-abyss shadow-[0_40px_120px_-30px_rgba(0,0,0,1)]"
            >
              <div className="flex items-center gap-3 border-b border-white/[0.06] px-4">
                <Search className="h-4 w-4 shrink-0 text-faint" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Where do you want to go?"
                  className="h-13 flex-1 bg-transparent py-4 text-[0.9rem] text-ink outline-none placeholder:text-faint"
                />
                <kbd className="hairline rounded px-1.5 py-0.5 font-mono text-[0.58rem] text-faint">
                  ESC
                </kbd>
              </div>

              <ul className="max-h-80 overflow-y-auto p-2">
                {results.length === 0 && (
                  <li className="px-3 py-6 text-center text-[0.82rem] text-faint">
                    Nothing matches “{query}”.
                  </li>
                )}
                {results.map((c, i) => {
                  const Icon = c.icon;
                  const active = i === cursor;
                  return (
                    <li key={c.id}>
                      <button
                        onMouseEnter={() => setCursor(i)}
                        onClick={() => {
                          setOpen(false);
                          c.run();
                        }}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? "text-ice-300" : "text-faint"}`}
                        />
                        <span className="flex-1 text-[0.86rem] text-ink">
                          {c.label}
                        </span>
                        <span className="hidden text-[0.72rem] text-faint sm:block">
                          {c.hint}
                        </span>
                        <ArrowRight
                          className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                            active ? "opacity-100 text-ice-300" : "opacity-0"
                          }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
