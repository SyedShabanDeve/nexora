import { useRef } from "react";
import { m, useScroll, useTransform, useSpring } from "motion/react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import WindowFrame from "@/components/ui/WindowFrame";
import CoreGraph from "@/components/panels/CoreGraph";
import ChatPanel from "@/components/panels/ChatPanel";
import VitalsPanel from "@/components/panels/VitalsPanel";
import AgentTown from "@/components/town/AgentTown";

/** Chips that hover in front of the app window, overlapping its edges. */
const CALLOUTS = [
  {
    label: "VOICE",
    body: "Interrupt it mid-sentence",
    hue: "#9c8dff",
    pos: "-left-6 top-[22%] xl:-left-14",
    z: 150,
    delay: 0.25,
  },
  {
    label: "ORION · OPS",
    body: "Opening Photoshop…",
    hue: "#ffc46b",
    pos: "-right-6 top-[46%] xl:-right-16",
    z: 190,
    delay: 0.45,
  },
  {
    label: "MEMORY",
    body: "Remembers last month",
    hue: "#45d9f8",
    pos: "-left-4 bottom-[14%] xl:-left-12",
    z: 110,
    delay: 0.65,
  },
] as const;

const HIGHLIGHTS = [
  { title: "Voice", body: "Talks back like a person — not a prompt box." },
  { title: "System Core", body: "Memory, skills and soul, visibly alive." },
  { title: "Agent Town", body: "Your AI team, always on duty." },
];

export default function CommandCenter() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "start 0.25"],
  });

  // The mock lies back like a screen on a desk, then rises to meet the reader.
  const rotate = useSpring(useTransform(scrollYProgress, [0, 1], [17, 0]), {
    stiffness: 90,
    damping: 22,
    restDelta: 0.001,
  });
  const scale = useSpring(useTransform(scrollYProgress, [0, 1], [0.9, 1]), {
    stiffness: 90,
    damping: 22,
  });

  return (
    <Section id="command-center" className="pt-10 md:pt-16">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <Kicker>Inside Nexora</Kicker>
        </Reveal>
        <h2 className="mt-5 font-display text-[clamp(2rem,5.2vw,3.5rem)] leading-[1.02] font-bold tracking-[-0.03em] text-gradient-ice">
          <RevealWords text="This is your command center." />
        </h2>
        <Reveal delay={0.15}>
          <p className="mx-auto mt-5 max-w-lg text-[0.98rem] leading-relaxed text-muted">
            One screen. A core you can watch think, a crew you can watch work,
            and a conversation that ties the two together.
          </p>
        </Reveal>
      </div>

      {/* ---------- the mock ---------- */}
      <div ref={ref} className="mt-16 [perspective:1800px]">
        <m.div
          style={{ rotateX: rotate, scale, transformStyle: "preserve-3d" }}
          className="origin-top"
        >
          <div className="relative">
            {/* glow bed */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-x-16 -top-10 bottom-0 rounded-[3rem] bg-ice-500/[0.08] blur-[90px]"
            />

            <WindowFrame className="relative">
              <div className="grid gap-px bg-white/[0.05] lg:grid-cols-[210px_1fr_286px]">
                {/* left rail */}
                <div className="hidden bg-abyss lg:block">
                  <VitalsPanel />
                </div>

                {/* center stack */}
                <div className="bg-abyss">
                  <div className="border-b border-white/[0.06] px-4 py-3">
                    <CoreGraph className="mx-auto h-auto w-full max-w-[380px]" />
                  </div>
                  <div className="p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="font-mono text-[0.56rem] tracking-[0.22em] text-faint">
                        AGENT TOWN
                      </span>
                      <span className="h-px flex-1 bg-white/[0.07]" />
                      <span className="font-mono text-[0.56rem] tracking-[0.18em] text-ice-400">
                        4 ONLINE
                      </span>
                    </div>
                    <AgentTown
                      className="rounded-lg"
                      interactive={false}
                      showBubbles
                      lean={0}
                      scale={0.62}
                    />
                  </div>
                </div>

                {/* right rail */}
                <div className="hidden bg-abyss lg:block">
                  <ChatPanel className="min-h-[420px]" />
                </div>
              </div>
            </WindowFrame>

            {/* Callouts that lift off the screen and break past its edges. */}
            {CALLOUTS.map((c) => (
              <m.div
                key={c.label}
                className={`pointer-events-none absolute hidden lg:block ${c.pos}`}
                style={{ z: c.z, transformStyle: "preserve-3d" }}
                initial={{ opacity: 0, scale: 0.85 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-15% 0px" }}
                transition={{ duration: 0.7, delay: c.delay, ease: [0.22, 1, 0.36, 1] }}
              >
                <m.div
                  animate={{ y: [0, -9, 0] }}
                  transition={{
                    duration: 5.5 + c.delay * 2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="glass hairline flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 whitespace-nowrap"
                  style={{ boxShadow: `0 30px 70px -24px ${c.hue}90` }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: c.hue, boxShadow: `0 0 10px 2px ${c.hue}80` }}
                  />
                  <span className="flex flex-col">
                    <span
                      className="font-mono text-[0.55rem] tracking-[0.18em]"
                      style={{ color: c.hue }}
                    >
                      {c.label}
                    </span>
                    <span className="text-[0.74rem] text-ink-dim">{c.body}</span>
                  </span>
                </m.div>
              </m.div>
            ))}
          </div>
        </m.div>
      </div>

      {/* ---------- highlight strip ---------- */}
      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {HIGHLIGHTS.map((h, i) => (
          <Reveal key={h.title} delay={i * 0.08}>
            <div className="glass hairline h-full rounded-xl px-4 py-3.5">
              <p className="font-display text-[0.9rem] font-semibold text-ink">
                {h.title}
              </p>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-muted">
                {h.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
