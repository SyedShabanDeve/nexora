import { Suspense, lazy, useEffect, useState } from "react";
import { m } from "motion/react";
import { ArrowRight, Download, Apple, Monitor, Smartphone } from "lucide-react";
import Button from "@/components/ui/Button";
import Magnetic from "@/components/ui/Magnetic";
import HeroFloaters from "@/components/HeroFloaters";
import { Chip } from "@/components/ui/Section";
import { RevealWords } from "@/components/ui/Reveal";
import { useDeviceTier } from "@/lib/useDeviceTier";
import { openDownload } from "@/lib/download";

// three.js is 235 kB gzipped; the hero copy must never wait on it.
const CoreScene = lazy(() => import("@/components/three/CoreScene"));

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  const [showScene, setShowScene] = useState(false);
  const tier = useDeviceTier();

  useEffect(() => {
    if (tier === "none") return;
    // Let the text paint and the fonts settle before handing over the GPU.
    const t = window.setTimeout(() => setShowScene(true), 180);
    return () => window.clearTimeout(t);
  }, [tier]);

  return (
    <section className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 pt-32 pb-16 sm:px-8">
      {/* ---------- backdrop ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20">
        <div className="grid-floor absolute inset-0 opacity-[0.55] mask-fade-b" />
        <div className="absolute top-1/2 left-1/2 h-[46rem] w-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice-500/[0.09] blur-[130px]" />
        <div className="absolute top-[38%] left-[22%] h-72 w-72 rounded-full bg-vio-500/[0.10] blur-[110px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,var(--color-void)_78%)]" />
      </div>

      {/* ---------- live core ---------- */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center"
      >
        <div className="h-[min(92vh,58rem)] w-full max-w-[76rem] opacity-90">
          {showScene ? (
            <Suspense fallback={null}>
              <CoreScene
                className="h-full w-full"
                quality={tier === "low" ? "low" : "high"}
              />
            </Suspense>
          ) : (
            // Static stand-in so the composition holds while 3D loads — or
            // permanently, on devices where we never light the canvas.
            <div className="flex h-full w-full items-center justify-center">
              <div className="h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(127,233,255,0.30)_0%,rgba(124,102,245,0.14)_45%,transparent_70%)] blur-2xl" />
            </div>
          )}
        </div>
      </div>

      {/* ---------- floating readouts ---------- */}
      <HeroFloaters />

      {/* ---------- content ---------- */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center text-center">
        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
        >
          <Chip>
            <span className="h-1.5 w-1.5 rounded-full bg-ice-400 shadow-[0_0_8px_2px] shadow-ice-400/60" />
            Built for people who grew up on sci-fi
          </Chip>
        </m.div>

        <h1 className="mt-8 font-display text-[clamp(2.6rem,8.2vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.035em]">
          <span className="block text-gradient-ice">
            <RevealWords text="Your desktop" delay={0.18} />
          </span>
          <span className="mt-1.5 block text-gradient-signal">
            <RevealWords text="just woke up." delay={0.32} />
          </span>
        </h1>

        <m.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.72 }}
          className="mt-7 max-w-xl text-[0.98rem] leading-relaxed text-ink-dim sm:text-[1.05rem]"
        >
          Nexora replaces the silent, flat PC with a living one. A voice that
          answers like a person. A core you can watch think. And a crew of
          agents that quietly finish the work while you get on with your day.
        </m.p>

        <m.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.85 }}
          className="mt-10 flex flex-col items-center gap-3 sm:flex-row"
        >
          <Magnetic className="inline-block w-full sm:w-auto">
            <Button
              href="#download"
              size="lg"
              className="w-full sm:w-auto"
              onClick={(e) => {
                e.preventDefault();
                openDownload();
              }}
            >
              <Download className="h-4 w-4" />
              Download free
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
          </Magnetic>
          <Magnetic className="inline-block w-full sm:w-auto">
            <Button
              href="#command-center"
              variant="ghost"
              size="lg"
              className="w-full sm:w-auto"
            >
              See it running
            </Button>
          </Magnetic>
        </m.div>

        <m.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1 }}
          className="kicker mt-6 text-faint"
        >
          Free forever · No account · No licence key
        </m.p>

        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: EASE, delay: 1.1 }}
          className="mt-14 flex flex-wrap items-center justify-center gap-2.5"
        >
          <Chip className="normal-case">
            <Monitor className="h-3.5 w-3.5 text-ice-400" />
            <span className="tracking-normal">Windows 10 &amp; 11</span>
          </Chip>
          <Chip className="normal-case">
            <Apple className="h-3.5 w-3.5 text-ice-400" />
            <span className="tracking-normal">macOS 12+</span>
          </Chip>
          {/* Dimmer than the others on purpose: the phone build talks, but it
              can't touch a machine, and the chip shouldn't imply parity. */}
          <Chip className="normal-case opacity-75">
            <Smartphone className="h-3.5 w-3.5 text-ice-400" />
            <span className="tracking-normal">Android · voice only</span>
          </Chip>
        </m.div>
      </div>

      {/* ---------- scroll cue ---------- */}
      <m.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 1 }}
        className="absolute bottom-7 left-1/2 -translate-x-1/2"
      >
        <div className="hairline relative h-10 w-6 overflow-hidden rounded-full">
          <m.span
            className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-ice-300"
            animate={{ y: [7, 24, 7], opacity: [0, 1, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </m.div>
    </section>
  );
}
