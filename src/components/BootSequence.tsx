import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { LogoMark } from "@/components/ui/Logo";

const LINES = [
  "initialising containment shell",
  "mounting local storage · 4 volumes",
  "waking system core",
  "loading agents · aria kai vera orion",
  "voice channel open",
];

const STEP_MS = 240;
const KEY = "nexora:booted";

/**
 * First-visit boot overlay. Runs once per tab session — a returning visitor
 * scrolling back to the page should never sit through it twice.
 */
export default function BootSequence() {
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || sessionStorage.getItem(KEY)) return;

    sessionStorage.setItem(KEY, "1");
    setShow(true);
    document.body.style.overflow = "hidden";

    const timers = LINES.map((_, i) =>
      window.setTimeout(() => setStep(i + 1), STEP_MS * (i + 1)),
    );
    const done = window.setTimeout(
      () => {
        setShow(false);
        document.body.style.overflow = "";
      },
      STEP_MS * LINES.length + 620,
    );

    return () => {
      timers.forEach(window.clearTimeout);
      window.clearTimeout(done);
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <m.div
          exit={{ opacity: 0, filter: "blur(12px)" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-void"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="grid-floor absolute inset-0 opacity-40" />
            <div className="absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice-500/10 blur-[100px]" />
          </div>

          <m.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <LogoMark className="h-14 w-14" />
          </m.div>

          <p className="relative mt-5 font-display text-sm font-bold tracking-[0.42em] text-ink">
            NEXORA
          </p>

          {/* progress hairline */}
          <div className="relative mt-7 h-px w-56 overflow-hidden bg-white/10">
            <m.div
              className="h-full bg-gradient-to-r from-ice-400 to-vio-400"
              initial={{ width: "0%" }}
              animate={{ width: `${(step / LINES.length) * 100}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            />
          </div>

          <ul className="relative mt-6 h-24 w-72 space-y-1">
            {LINES.slice(0, step).map((l) => (
              <m.li
                key={l}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
                className="flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.1em] text-faint"
              >
                <span className="text-emerald-400">ok</span>
                {l}
              </m.li>
            ))}
          </ul>
        </m.div>
      )}
    </AnimatePresence>
  );
}
