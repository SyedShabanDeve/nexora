import { Maximize2 } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import AgentTown from "@/components/town/AgentTown";
import { AGENTS } from "@/lib/content";

const POINTS = [
  "Four resident agents, each with a desk, a speciality and a live status.",
  "Hand a job to whoever fits — face to face, not through a settings menu.",
  "They walk to the core, sync, and get back to work. You just watch.",
];

export default function AgentTownSection() {
  return (
    <Section id="agent-town">
      <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.15fr]">
        {/* copy */}
        <div>
          <Reveal>
            <Kicker>Agent Town</Kicker>
          </Reveal>
          <h2 className="mt-5 font-display text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[1.05] font-bold tracking-[-0.03em] text-gradient-ice">
            <RevealWords text="A living office, inside your PC." />
          </h2>
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-muted">
              Aria, Kai, Vera and Orion aren't decorations. They're real agents
              with roles, desks and live status — a small team that happens to
              live on your machine.
            </p>
          </Reveal>

          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p, i) => (
              <Reveal key={p} delay={0.18 + i * 0.08}>
                <li className="flex gap-3 text-[0.9rem] leading-relaxed text-ink-dim">
                  <span className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-ice-400 shadow-[0_0_6px_1px] shadow-ice-400/60" />
                  {p}
                </li>
              </Reveal>
            ))}
          </ul>

          {/* roster */}
          <div className="mt-9 flex flex-wrap gap-2">
            {AGENTS.map((a, i) => (
              <Reveal key={a.id} delay={0.3 + i * 0.06}>
                <span className="hairline flex items-center gap-2 rounded-full bg-white/[0.03] px-3 py-1.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: a.hue, boxShadow: `0 0 8px 1px ${a.hue}80` }}
                  />
                  <span className="font-mono text-[0.64rem] tracking-[0.14em] text-ink-dim uppercase">
                    {a.name} · {a.role}
                  </span>
                </span>
              </Reveal>
            ))}
          </div>
        </div>

        {/* town */}
        <Reveal delay={0.1}>
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-vio-500/[0.07] blur-[70px]"
            />
            {/* No overflow clipping here on purpose — the agents and their
                task bubbles are meant to break past the card edge. */}
            <div className="hairline relative rounded-2xl bg-abyss px-3 pt-16 pb-14 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)]">
              <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 rounded-full bg-void/70 px-2.5 py-1 backdrop-blur">
                <Maximize2 className="h-3 w-3 text-ice-400" />
                <span className="font-mono text-[0.56rem] tracking-[0.16em] text-ink-dim">
                  HOVER TO EXPLORE
                </span>
              </div>
              <AgentTown lean={14} />
            </div>
            <p className="mt-5 text-center font-mono text-[0.6rem] tracking-[0.16em] text-faint">
              LIVE SIMULATION · MOVE YOUR CURSOR TO TILT THE FLOOR
            </p>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
