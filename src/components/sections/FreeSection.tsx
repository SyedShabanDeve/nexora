import { Check, Download, Cloud, HardDrive, Sparkles } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import Button from "@/components/ui/Button";
import Magnetic from "@/components/ui/Magnetic";
import Tilt3D from "@/components/ui/Tilt3D";
import { OFFER } from "@/lib/content";
import { openDownload } from "@/lib/download";

/**
 * "Free" invites exactly one question — what's the catch — so this section
 * answers it directly rather than repeating the word. The three engine cards
 * are the real answer: the software costs nothing, and two of the three ways
 * to power it cost nothing either.
 */
const ENGINES = [
  {
    name: "Gemini",
    cost: "Free tier",
    detail: "A key from Google AI Studio, no card required. The default, and enough for daily work.",
    icon: Cloud,
    hue: "#5df2c0",
  },
  {
    name: "Ollama",
    cost: "Free forever",
    detail: "Runs the model on your own PC. No key, no account, no internet. Slower, but nothing leaves the machine.",
    icon: HardDrive,
    hue: "#9c8dff",
  },
  {
    name: "Claude",
    cost: "You pay Anthropic",
    detail: "Markedly better at long, multi-step work. Billed to your own account — we never see a cent of it.",
    icon: Sparkles,
    hue: "#45d9f8",
  },
];

export default function FreeSection() {
  return (
    <Section id="get-it">
      <div className="text-center">
        <Reveal>
          <Kicker>No plans, no tiers</Kicker>
        </Reveal>
        <h2 className="mx-auto mt-5 max-w-3xl font-display text-[clamp(2rem,5.6vw,3.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-gradient-ice">
          <RevealWords text="Free. And we mean it." />
        </h2>
        <Reveal delay={0.12}>
          <p className="mx-auto mt-6 max-w-xl text-[1rem] leading-relaxed text-muted">
            {OFFER.note}
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.16} className="mx-auto mt-14 max-w-2xl">
        <Tilt3D max={5} lift={18} perspective={1600}>
          <div className="hairline relative rounded-2xl bg-surface/70 p-7 sm:p-9">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-[2.6rem] leading-none font-bold tracking-tight text-ink">
                Rs 0
              </span>
              <span className="text-[0.9rem] text-muted">forever</span>
              <span className="ml-auto rounded-full bg-mint/15 px-3 py-1 font-mono text-[0.6rem] tracking-[0.16em] text-mint uppercase">
                {OFFER.badge}
              </span>
            </div>

            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {OFFER.includes.map((item) => (
                <li key={item} className="flex gap-2.5 text-[0.88rem] leading-relaxed text-ink-dim">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>

            <Magnetic className="mt-8 block">
              <Button
                href="#download"
                variant="signal"
                size="lg"
                className="w-full"
                onClick={(e) => {
                  e.preventDefault();
                  openDownload();
                }}
              >
                <Download className="h-4 w-4" />
                {OFFER.cta}
              </Button>
            </Magnetic>

            <p className="mt-4 text-center text-[0.74rem] leading-relaxed text-faint">
              Windows 10 &amp; 11 · No account · Uninstall cleanly any time
            </p>
          </div>
        </Tilt3D>
      </Reveal>

      {/* ---------- how it's free ---------- */}
      <div className="mt-16">
        <Reveal>
          <p className="text-center text-[0.9rem] text-muted">
            Nexora needs a model to think with. You pick which — and two of the
            three cost nothing.
          </p>
        </Reveal>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          {ENGINES.map((engine, i) => {
            const Icon = engine.icon;
            return (
              <Reveal key={engine.name} delay={0.08 * i} className="h-full">
                <div className="hairline h-full rounded-xl bg-surface/60 p-5">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ background: `${engine.hue}1f`, color: engine.hue }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <p className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-[1rem] font-semibold text-ink">
                      {engine.name}
                    </span>
                    <span
                      className="font-mono text-[0.6rem] tracking-[0.12em] uppercase"
                      style={{ color: engine.hue }}
                    >
                      {engine.cost}
                    </span>
                  </p>
                  <p className="mt-2 text-[0.84rem] leading-relaxed text-muted">
                    {engine.detail}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
