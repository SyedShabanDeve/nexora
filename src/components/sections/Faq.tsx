import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Plus } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import { FAQ } from "@/lib/content";

function Row({
  q,
  a,
  open,
  onToggle,
}: {
  q: string;
  a: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="hairline overflow-hidden rounded-xl bg-surface/60 transition-colors duration-300 hover:hairline-strong">
      <button
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="text-[0.92rem] font-medium text-ink">{q}</span>
        <m.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-ice-300"
        >
          <Plus className="h-3.5 w-3.5" />
        </m.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 text-[0.87rem] leading-relaxed text-muted">
              {a}
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Section id="faq">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <Kicker>FAQ</Kicker>
        </Reveal>
        <h2 className="mt-5 font-display text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[1.05] font-bold tracking-[-0.03em] text-gradient-ice">
          <RevealWords text="Straight answers." />
        </h2>
        <Reveal delay={0.12}>
          <p className="mt-4 text-[0.95rem] text-muted">
            The things people actually ask before buying.
          </p>
        </Reveal>
      </div>

      <div className="mx-auto mt-12 max-w-3xl space-y-2.5">
        {FAQ.map((item, i) => (
          <Reveal key={item.q} delay={Math.min(i * 0.04, 0.2)}>
            <Row
              q={item.q}
              a={item.a}
              open={open === i}
              onToggle={() => setOpen(open === i ? null : i)}
            />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
