import { m } from "motion/react";
import { Check, Loader2, Clock } from "lucide-react";
import Section, { Kicker } from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import WindowFrame from "@/components/ui/WindowFrame";
import { TASK_FEED } from "@/lib/content";

const POINTS = [
  "Task cards show what every agent is doing, the moment it happens.",
  "Finished work flows back into your chat — summaries, files, answers.",
  "Queue more jobs or step in anytime. You're still the manager here.",
];

const STATE_UI = {
  done: { icon: Check, label: "DONE", cls: "text-emerald-400" },
  run: { icon: Loader2, label: "RUNNING", cls: "text-ice-400" },
  queue: { icon: Clock, label: "QUEUED", cls: "text-faint" },
} as const;

export default function LiveTasks() {
  return (
    <Section id="live-tasks">
      <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_1fr]">
        {/* feed */}
        <Reveal className="order-2 lg:order-1">
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-ice-500/[0.07] blur-[70px]"
            />
            <WindowFrame title="NEXORA · TASK QUEUE" className="relative">
              <div className="divide-y divide-white/[0.05]">
                {TASK_FEED.map((t, i) => {
                  const ui = STATE_UI[t.state];
                  const Icon = ui.icon;
                  return (
                    <m.div
                      key={t.text}
                      initial={{ opacity: 0, x: -14 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: "-10% 0px" }}
                      transition={{ duration: 0.5, delay: i * 0.09 }}
                      className="flex items-center gap-3 px-4 py-3.5"
                    >
                      <span
                        className="h-6 w-[3px] shrink-0 rounded-full"
                        style={{ background: t.hue, boxShadow: `0 0 10px 0 ${t.hue}` }}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className="font-mono text-[0.58rem] tracking-[0.18em]"
                          style={{ color: t.hue }}
                        >
                          {t.agent.toUpperCase()}
                        </p>
                        <p className="mt-0.5 truncate text-[0.82rem] text-ink-dim">
                          {t.text}
                        </p>
                      </div>
                      <span
                        className={`flex shrink-0 items-center gap-1.5 font-mono text-[0.56rem] tracking-[0.14em] ${ui.cls}`}
                      >
                        <Icon
                          className={`h-3 w-3 ${t.state === "run" ? "animate-spin" : ""}`}
                        />
                        <span className="hidden sm:inline">{ui.label}</span>
                      </span>
                      <span className="w-9 shrink-0 text-right font-mono text-[0.56rem] text-faint">
                        {t.time}
                      </span>
                    </m.div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
                <span className="font-mono text-[0.56rem] tracking-[0.18em] text-faint">
                  6 TASKS · 2 RUNNING
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[0.56rem] tracking-[0.18em] text-emerald-400/80">
                  <span className="h-1 w-1 rounded-full bg-emerald-400" />
                  QUEUE HEALTHY
                </span>
              </div>
            </WindowFrame>
          </div>
        </Reveal>

        {/* copy */}
        <div className="order-1 lg:order-2">
          <Reveal>
            <Kicker tone="vio">Live Tasks</Kicker>
          </Reveal>
          <h2 className="mt-5 font-display text-[clamp(1.9rem,4.6vw,3.1rem)] leading-[1.05] font-bold tracking-[-0.03em] text-gradient-ice">
            <RevealWords text="And yes — they actually work." />
          </h2>
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-muted">
              Ask once and walk away. Nexora splits the job across the crew,
              runs it on your machine, and reports back with the finished thing
              — not a list of steps for you to do.
            </p>
          </Reveal>

          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p, i) => (
              <Reveal key={p} delay={0.18 + i * 0.08}>
                <li className="flex gap-3 text-[0.9rem] leading-relaxed text-ink-dim">
                  <span className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-vio-400 shadow-[0_0_6px_1px] shadow-vio-400/60" />
                  {p}
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
