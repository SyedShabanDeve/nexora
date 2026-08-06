import { ArrowRight, Download } from "lucide-react";
import Section from "@/components/ui/Section";
import Reveal, { RevealWords } from "@/components/ui/Reveal";
import Button from "@/components/ui/Button";
import Magnetic from "@/components/ui/Magnetic";
import { openDownload } from "@/lib/download";

export default function FinalCta() {
  return (
    <Section id="download" className="pb-32">
      <div className="relative overflow-hidden rounded-[2rem] px-6 py-20 text-center sm:px-14">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="grid-floor absolute inset-0 opacity-40" />
          <div className="absolute bottom-0 left-1/2 h-72 w-[40rem] -translate-x-1/2 translate-y-1/3 rounded-full bg-ice-500/[0.14] blur-[100px]" />
          <div className="hairline absolute inset-0 rounded-[2rem]" />
        </div>

        <h2 className="mx-auto max-w-2xl font-display text-[clamp(2.1rem,5.6vw,3.8rem)] leading-[1.02] font-bold tracking-[-0.035em] text-gradient-ice">
          <RevealWords text="Your desktop is waiting." />
        </h2>

        <Reveal delay={0.14}>
          <p className="mx-auto mt-6 max-w-lg text-[1rem] leading-relaxed text-muted">
            Download free, activate once, and live in 2070. No subscriptions —
            ever.
          </p>
        </Reveal>

        <Reveal delay={0.22}>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
                Download for Windows
              </Button>
            </Magnetic>
            <Magnetic className="inline-block w-full sm:w-auto">
              <Button
                href="#faq"
                variant="ghost"
                size="lg"
                className="w-full sm:w-auto"
              >
                Read the FAQ
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Magnetic>
          </div>
        </Reveal>

        <Reveal delay={0.3}>
          <p className="kicker mt-8 text-faint">
            Windows 10 &amp; 11 · 4 GB free space · Bring your own AI key
          </p>
        </Reveal>
      </div>
    </Section>
  );
}
