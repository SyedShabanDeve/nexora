import { Star } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import { TESTIMONIALS } from "@/lib/content";
import { cn } from "@/lib/utils";

const HUES = ["#45d9f8", "#9c8dff", "#5df2c0", "#ffc46b"];

type Item = (typeof TESTIMONIALS)[number];

function Card({ t, i }: { t: Item; i: number }) {
  const hue = HUES[i % HUES.length];
  const initials = t.name
    .split(" ")
    .map((p) => p[0])
    .join("");

  return (
    <figure className="hairline w-[19.5rem] shrink-0 rounded-2xl bg-surface/70 p-5 transition-colors duration-300 hover:hairline-strong sm:w-[22rem]">
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full font-display text-[0.72rem] font-bold text-void"
          style={{ background: hue }}
        >
          {initials}
        </span>
        <div className="min-w-0">
          <figcaption className="truncate text-[0.85rem] font-medium text-ink">
            {t.name}
          </figcaption>
          <p className="truncate font-mono text-[0.6rem] tracking-[0.14em] text-faint uppercase">
            {t.role} · {t.city}
          </p>
        </div>
      </div>

      <blockquote className="mt-4 text-[0.85rem] leading-relaxed text-ink-dim">
        “{t.quote}”
      </blockquote>

      <div className="mt-4 flex gap-0.5" aria-label="5 out of 5 stars">
        {Array.from({ length: 5 }).map((_, s) => (
          <Star key={s} className="h-3 w-3 fill-amber-glow text-amber-glow" />
        ))}
      </div>
    </figure>
  );
}

function Row({
  items,
  offset,
  reverse,
}: {
  items: Item[];
  offset: number;
  reverse?: boolean;
}) {
  // The list is rendered twice so the -50% keyframe lands on a seamless loop.
  const loop = [...items, ...items];
  return (
    <div className="mask-fade-x overflow-hidden">
      <div
        className={cn(
          "flex w-max gap-3 pause-on-hover",
          reverse ? "animate-marquee-rev" : "animate-marquee",
        )}
      >
        {loop.map((t, i) => (
          <Card key={`${t.name}-${i}`} t={t} i={i + offset} />
        ))}
      </div>
    </div>
  );
}

export default function Testimonials() {
  const half = Math.ceil(TESTIMONIALS.length / 2);
  const rowA = TESTIMONIALS.slice(0, half);
  const rowB = TESTIMONIALS.slice(half);

  return (
    <Section id="reviews" container={false} className="overflow-hidden">
      <div className="mx-auto mb-14 max-w-2xl px-5 text-center sm:px-8">
        <Reveal>
          <Kicker tone="vio">From people who run it</Kicker>
        </Reveal>
        <h2 className="mt-5 font-display text-[clamp(1.9rem,4.8vw,3.2rem)] leading-[1.04] font-bold tracking-[-0.03em] text-gradient-ice">
          <RevealWords text="They didn't buy software." />
          <br />
          <span className="text-muted">
            <RevealWords text="They lived in it." delay={0.15} />
          </span>
        </h2>
      </div>

      <div className="space-y-3">
        <Row items={rowA} offset={0} />
        <Row items={rowB} offset={2} reverse />
      </div>
    </Section>
  );
}
