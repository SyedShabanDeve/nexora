import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Mic } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";

const BARS = 68;
const R_INNER = 74;

/* Deterministic per-bar amplitude so the ring looks like a waveform,
   not noise, and renders identically on every mount. */
function amplitude(i: number) {
  const a = Math.sin(i * 0.55) * 0.5 + 0.5;
  const b = Math.sin(i * 1.9 + 1.2) * 0.5 + 0.5;
  return 8 + (a * 0.65 + b * 0.35) * 26;
}

/**
 * Every exchange here is something the app genuinely does — reading files,
 * searching the disk, opening things, running a command behind an approval
 * prompt. Writing a slicker demo would be easy and would be a lie.
 */
const EXCHANGES = [
  {
    you: "Nexora, aaj ki meeting notes padho.",
    it: "Teen cheezain hain. Client call chaar baje, design review chhe baje shift ho gaya, aur budget approve ho gaya.",
  },
  {
    you: "Find last month's expense sheet.",
    it: "Found it in Documents/Finance — expenses-october.xlsx, changed on the 3rd. Opening it now.",
  },
  {
    you: "Rename every invoice to date-vendor.",
    it: "312 files in Documents/Invoices. Here's the first one so you can check the pattern — say the word and I'll do the rest.",
  },
];

function VoiceOrb() {
  return (
    <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
      <div
        aria-hidden
        className="absolute inset-0 rounded-full bg-ice-500/[0.13] blur-[60px]"
      />

      <svg viewBox="-120 -120 240 240" className="absolute inset-0 h-full w-full">
        {Array.from({ length: BARS }).map((_, i) => {
          const angle = (i / BARS) * Math.PI * 2;
          const len = amplitude(i);
          const x1 = Math.cos(angle) * R_INNER;
          const y1 = Math.sin(angle) * R_INNER;
          const x2 = Math.cos(angle) * (R_INNER + len);
          const y2 = Math.sin(angle) * (R_INNER + len);
          return (
            <m.line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={i % 7 === 0 ? "#9c8dff" : "#45d9f8"}
              strokeWidth={2}
              strokeLinecap="round"
              animate={{ opacity: [0.25, 0.95, 0.25], pathLength: [0.35, 1, 0.35] }}
              transition={{
                duration: 1.8 + (i % 5) * 0.22,
                repeat: Infinity,
                ease: "easeInOut",
                delay: (i % 11) * 0.09,
              }}
            />
          );
        })}

        <circle r={R_INNER - 8} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={1} />
        <m.circle
          r={R_INNER - 8}
          fill="none"
          stroke="#7fe9ff"
          strokeWidth={1.4}
          strokeDasharray="30 400"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
        />
      </svg>

      <m.div
        className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-ice-400 to-vio-500 shadow-[0_0_60px_-8px] shadow-ice-400/70"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <Mic className="h-8 w-8 text-void" />
      </m.div>
    </div>
  );
}

export default function VoiceSection() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setI((v) => (v + 1) % EXCHANGES.length), 6200);
    return () => window.clearInterval(id);
  }, []);

  const ex = EXCHANGES[i];

  return (
    <Section id="voice" className="overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-ice-400/25 to-transparent"
      />

      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1fr]">
        <Reveal className="flex justify-center lg:justify-start">
          <VoiceOrb />
        </Reveal>

        <div>
          <Reveal>
            <Kicker>Voice</Kicker>
          </Reveal>
          <h2 className="mt-5 font-display text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[1.05] font-bold tracking-[-0.03em] text-gradient-ice">
            <RevealWords text="Stop typing. Just say it." />
          </h2>
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-muted">
              Real conversation, not command syntax. Interrupt it mid-sentence
              and it stops. Change your mind halfway and it keeps up. Switch
              from English to Urdu and it doesn't blink.
            </p>
          </Reveal>

          {/* rotating transcript */}
          <div className="mt-9 min-h-[9.5rem]">
            <AnimatePresence mode="wait">
              <m.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45 }}
                className="space-y-3"
              >
                <div className="glass hairline rounded-2xl rounded-br-md px-4 py-3">
                  <p className="mb-1 font-mono text-[0.56rem] tracking-[0.2em] text-faint">
                    YOU
                  </p>
                  <p className="text-[0.88rem] text-ink-dim">{ex.you}</p>
                </div>
                <div className="hairline rounded-2xl rounded-bl-md bg-ice-500/[0.07] px-4 py-3">
                  <p className="mb-1 font-mono text-[0.56rem] tracking-[0.2em] text-ice-400">
                    NEXORA
                  </p>
                  <p className="text-[0.88rem] leading-relaxed text-ink">{ex.it}</p>
                </div>
              </m.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex gap-1.5">
            {EXCHANGES.map((_, n) => (
              <button
                key={n}
                onClick={() => setI(n)}
                aria-label={`Show exchange ${n + 1}`}
                className={`h-1 rounded-full transition-all duration-500 ${
                  n === i ? "w-8 bg-ice-400" : "w-3 bg-white/15 hover:bg-white/30"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
