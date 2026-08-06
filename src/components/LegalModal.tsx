import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { X } from "lucide-react";
import { LEGAL, onLegalRequest, type LegalId } from "@/lib/legal";
import { BRAND } from "@/lib/content";

const TABS: LegalId[] = ["terms", "privacy", "licence"];

export default function LegalModal() {
  const [id, setId] = useState<LegalId | null>(null);

  useEffect(() => onLegalRequest(setId), []);

  useEffect(() => {
    if (!id) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setId(null);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [id]);

  const doc = id ? LEGAL[id] : null;

  return (
    <AnimatePresence>
      {doc && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setId(null)}
          className="fixed inset-0 z-[85] flex items-end justify-center bg-void/85 p-4 backdrop-blur-xl sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={doc.title}
        >
          <m.div
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hairline flex max-h-[86svh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-abyss shadow-[0_50px_140px_-30px_rgba(0,0,0,1)]"
          >
            <div className="shrink-0 border-b border-white/[0.06] bg-white/[0.02] px-6 pt-6 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-[1.3rem] font-bold tracking-tight text-ink">
                    {doc.title}
                  </h2>
                  <p className="mt-1 font-mono text-[0.6rem] tracking-[0.14em] text-faint uppercase">
                    Last updated {doc.updated}
                  </p>
                </div>
                <button
                  onClick={() => setId(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.05] text-ink-dim transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {TABS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setId(t)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 font-mono text-[0.6rem] tracking-[0.14em] uppercase transition-colors ${
                      t === doc.id
                        ? "bg-ice-500/20 text-ice-200"
                        : "text-faint hover:bg-white/[0.05] hover:text-ink-dim"
                    }`}
                  >
                    {LEGAL[t].title.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
              <div className="space-y-6">
                {doc.sections.map((s) => (
                  <section key={s.heading}>
                    <h3 className="font-display text-[0.95rem] font-semibold text-ink">
                      {s.heading}
                    </h3>
                    <p className="mt-1.5 text-[0.86rem] leading-relaxed text-muted">
                      {s.body}
                    </p>
                  </section>
                ))}
              </div>

              <p className="mt-8 border-t border-white/[0.06] pt-5 text-[0.78rem] leading-relaxed text-faint">
                Questions about this document? Email{" "}
                <a
                  href={`mailto:${BRAND.email}`}
                  className="text-ice-400 underline underline-offset-2"
                >
                  {BRAND.email}
                </a>
                .
              </p>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
