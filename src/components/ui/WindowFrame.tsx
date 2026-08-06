import { cn } from "@/lib/utils";

/**
 * Desktop-app chrome used to frame every product mock, so the marketing
 * page and the actual application read as the same object.
 */
export default function WindowFrame({
  title = "NEXORA · SYSTEM ACTIVE",
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div
      className={cn(
        "hairline relative overflow-hidden rounded-2xl bg-abyss",
        "shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)]",
        className,
      )}
    >
      {/* title bar */}
      <div className="flex h-10 items-center gap-3 border-b border-white/[0.06] bg-white/[0.02] px-4">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2b3446]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2b3446]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2b3446]" />
        </div>
        <p className="flex-1 text-center font-mono text-[0.6rem] tracking-[0.24em] text-faint">
          {title}
        </p>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
          <span className="font-mono text-[0.58rem] tracking-widest text-faint">
            LIVE
          </span>
        </div>
      </div>

      <div className={cn("relative", bodyClassName)}>{children}</div>

      {/* screen sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.05)_0%,transparent_35%,transparent_65%,rgba(255,255,255,0.02)_100%)]"
      />
    </div>
  );
}
