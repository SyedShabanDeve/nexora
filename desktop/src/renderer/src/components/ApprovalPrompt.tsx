import { useEffect } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, ShieldAlert, X } from "lucide-react";
import { AGENTS } from "@shared/agents";
import type { ApprovalRequest } from "@shared/types";

/**
 * The gate in front of anything that changes the machine.
 *
 * Deliberately blocking and deliberately plain: it shows the exact path or
 * command, never a summary, because the whole point is that the user reads
 * what is about to happen. Deny is the default — Escape denies, and clicking
 * outside does nothing, so nothing destructive can be dismissed by accident.
 */
export default function ApprovalPrompt({
  request,
  onRespond,
}: {
  request: ApprovalRequest | null;
  onRespond: (id: string, allowed: boolean) => void;
}) {
  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onRespond(request.id, false);
      // Enter is not bound to allow — approving must be a deliberate click.
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, onRespond]);

  const agent = request ? AGENTS[request.agentId] : null;
  const high = request?.danger === "high";

  return (
    <AnimatePresence>
      {request && agent && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-void/85 p-6 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
        >
          <m.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="hairline w-full max-w-md overflow-hidden rounded-2xl bg-abyss shadow-[0_40px_120px_-30px_rgba(0,0,0,1)]"
            style={
              high ? { boxShadow: "inset 0 0 0 1px rgba(255,139,139,0.35)" } : undefined
            }
          >
            <div className="flex items-start gap-3 border-b border-white/[0.06] px-5 py-4">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: high ? "rgba(255,139,139,0.14)" : `${agent.hue}1f`,
                  color: high ? "#ff8b8b" : agent.hue,
                }}
              >
                <ShieldAlert className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p
                  className="font-mono text-[0.55rem] tracking-[0.18em]"
                  style={{ color: agent.hue }}
                >
                  {agent.name.toUpperCase()} WANTS TO
                </p>
                <h2 className="mt-0.5 font-display text-[1.05rem] font-semibold text-ink">
                  {request.action}
                </h2>
              </div>
            </div>

            <div className="px-5 py-4">
              <p className="kicker mb-1.5 text-faint">Target</p>
              <code className="selectable block max-h-32 overflow-auto rounded-lg bg-black/40 px-3 py-2.5 font-mono text-[0.74rem] leading-relaxed break-all text-ice-200">
                {request.target}
              </code>

              {request.detail && (
                <p className="mt-2 text-[0.76rem] leading-relaxed text-muted">
                  {request.detail}
                </p>
              )}

              {high && (
                <p className="mt-3 rounded-lg border border-[#ff8b8b]/25 bg-[#ff8b8b]/[0.07] px-3 py-2 text-[0.75rem] leading-relaxed text-[#ff9d9d]">
                  This can't be undone. Read the target above before allowing —
                  agents act on what they've read, and a file can contain
                  instructions they shouldn't follow.
                </p>
              )}
            </div>

            <div className="flex gap-2 border-t border-white/[0.06] px-5 py-4">
              <button
                onClick={() => onRespond(request.id, false)}
                autoFocus
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-white/[0.06] text-[0.84rem] font-medium text-ink transition-colors hover:bg-white/[0.11]"
              >
                <X className="h-3.5 w-3.5" />
                Deny
              </button>
              <button
                onClick={() => onRespond(request.id, true)}
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-[0.84rem] font-semibold transition-all hover:-translate-y-0.5"
                style={{
                  background: high
                    ? "linear-gradient(135deg,#ff8b8b,#e05a5a)"
                    : "linear-gradient(135deg,#16bfe4,#7c66f5)",
                  color: "#05060a",
                }}
              >
                <Check className="h-3.5 w-3.5" />
                Allow
              </button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
