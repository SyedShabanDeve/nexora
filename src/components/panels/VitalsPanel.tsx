import { m } from "motion/react";
import { cn } from "@/lib/utils";

const METERS = [
  { label: "Context", value: 72, hue: "#45d9f8" },
  { label: "Memory", value: 46, hue: "#5df2c0" },
  { label: "Voice", value: 88, hue: "#9c8dff" },
  { label: "Automation", value: 34, hue: "#ffc46b" },
];

/* Deterministic bars — a random() here would flicker on every re-render. */
const HISTOGRAM = [
  18, 34, 27, 52, 41, 63, 48, 71, 58, 44, 66, 82, 61, 47, 73, 55, 39, 68, 51, 76,
  62, 45, 58, 70,
];

export default function VitalsPanel({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-full flex-col gap-4 p-3.5", className)}>
      <div>
        <p className="font-mono text-[0.56rem] tracking-[0.22em] text-faint">
          SYSTEM VITALS
        </p>
        <p className="mt-2 font-display text-[1.6rem] leading-none font-bold tracking-tight text-ink">
          98.4<span className="ml-1 text-sm font-normal text-faint">%</span>
        </p>
        <p className="font-mono text-[0.56rem] tracking-[0.16em] text-emerald-400/80">
          CORE STABLE
        </p>
      </div>

      <div className="space-y-2.5">
        {METERS.map((meter, i) => (
          <div key={meter.label}>
            <div className="mb-1 flex justify-between font-mono text-[0.56rem] tracking-[0.14em] text-faint">
              <span>{meter.label.toUpperCase()}</span>
              <span style={{ color: meter.hue }}>{meter.value}%</span>
            </div>
            <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
              <m.div
                className="h-full rounded-full"
                style={{ background: meter.hue }}
                initial={{ width: 0 }}
                whileInView={{ width: `${meter.value}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, delay: 0.15 * i, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* activity histogram */}
      <div className="mt-auto">
        <p className="mb-2 font-mono text-[0.56rem] tracking-[0.22em] text-faint">
          AGENT LOAD · 24H
        </p>
        <div className="flex h-16 items-end gap-[3px]">
          {HISTOGRAM.map((h, i) => (
            <m.span
              key={i}
              className="flex-1 rounded-t-[2px] bg-gradient-to-t from-ice-600/40 to-ice-300/90"
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.025, ease: "easeOut" }}
            />
          ))}
        </div>
      </div>

      <div className="hairline rounded-lg bg-white/[0.02] p-2.5">
        <p className="font-mono text-[0.54rem] leading-relaxed tracking-[0.1em] text-faint">
          4 AGENTS ONLINE
          <br />
          <span className="text-ink-dim">2 WORKING · 2 IDLE</span>
        </p>
      </div>
    </div>
  );
}
