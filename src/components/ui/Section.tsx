import { cn } from "@/lib/utils";

export function Kicker({
  children,
  className,
  tone = "ice",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "ice" | "vio" | "muted";
}) {
  const tones = {
    ice: "text-ice-400",
    vio: "text-vio-300",
    muted: "text-muted",
  } as const;
  return (
    <span className={cn("kicker block", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Chip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "glass hairline inline-flex items-center gap-2 rounded-full px-3.5 py-1.5",
        "font-mono text-[0.66rem] tracking-[0.18em] text-ink-dim uppercase",
        className,
      )}
    >
      {children}
    </span>
  );
}

export default function Section({
  id,
  children,
  className,
  container = true,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
  container?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn("relative scroll-mt-24 px-5 py-24 sm:px-8 md:py-32", className)}
    >
      {container ? (
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      ) : (
        children
      )}
    </section>
  );
}
