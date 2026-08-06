import { useRef, type MouseEvent } from "react";
import {
  AudioLines,
  BrainCircuit,
  KeyRound,
  Languages,
  MousePointerClick,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import Tilt3D, { Layer } from "@/components/ui/Tilt3D";
import { FEATURES } from "@/lib/content";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  waveform: AudioLines,
  key: KeyRound,
  shield: ShieldCheck,
  cursor: MousePointerClick,
  brain: BrainCircuit,
  globe: Languages,
};

function Card({
  title,
  body,
  icon,
  className,
}: {
  title: string;
  body: string;
  icon: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const Icon = ICONS[icon] ?? AudioLines;

  // Cursor-tracked spotlight; written to CSS vars so hover costs no re-render.
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <Tilt3D max={9} lift={26} className={cn("h-full", className)}>
      <div
        ref={ref}
        onMouseMove={onMove}
        className="group hairline relative h-full rounded-2xl bg-surface/70 p-6 transition-colors duration-500 hover:hairline-strong"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Clipping lives on its own layer — putting overflow-hidden on the
            card would flatten every translateZ inside it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(69,217,248,0.12), transparent 65%)",
            }}
          />
        </div>

        <div className="relative" style={{ transformStyle: "preserve-3d" }}>
          <Layer z={46}>
            <span className="hairline inline-flex h-10 w-10 items-center justify-center rounded-xl bg-elevated text-ice-300 shadow-[0_18px_30px_-14px_rgba(0,0,0,0.9)] transition-colors duration-300 group-hover:text-ice-100">
              <Icon className="h-4.5 w-4.5" strokeWidth={1.6} />
            </span>
          </Layer>
          <Layer z={24}>
            <h3 className="mt-5 font-display text-[1.05rem] font-semibold tracking-tight text-ink">
              {title}
            </h3>
          </Layer>
          <Layer z={10}>
            <p className="mt-2 max-w-md text-[0.88rem] leading-relaxed text-muted">
              {body}
            </p>
          </Layer>
        </div>
      </div>
    </Tilt3D>
  );
}

export default function Features() {
  return (
    <Section id="features">
      <div className="max-w-2xl">
        <Reveal>
          <Kicker>Capabilities</Kicker>
        </Reveal>
        <h2 className="mt-5 font-display text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[1.05] font-bold tracking-[-0.03em] text-gradient-ice">
          <RevealWords text="Everything it does, it does on your machine." />
        </h2>
        <Reveal delay={0.12}>
          <p className="mt-5 text-[0.98rem] leading-relaxed text-muted">
            No cloud workspace to log into. No data sitting on someone else's
            server. Nexora lives on your disk and works with what's already
            there.
          </p>
        </Reveal>
      </div>

      <div className="mt-14 grid gap-3 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={(i % 3) * 0.08} className={cn("h-full", f.span)}>
            <Card title={f.title} body={f.body} icon={f.icon} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
