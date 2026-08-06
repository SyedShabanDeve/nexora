import { cn } from "@/lib/utils";

/**
 * Nexora mark: a hexagonal containment shell around a live core,
 * cut by a single orbital pass. Renders crisp at 20px and at 200px.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <defs>
        <linearGradient id="nx-shell" x1="20" y1="2" x2="20" y2="38">
          <stop offset="0%" stopColor="#b3f2ff" />
          <stop offset="55%" stopColor="#45d9f8" />
          <stop offset="100%" stopColor="#7c66f5" />
        </linearGradient>
        <radialGradient id="nx-core" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#7fe9ff" />
          <stop offset="100%" stopColor="#16bfe4" stopOpacity="0.25" />
        </radialGradient>
      </defs>

      {/* containment shell */}
      <path
        d="M20 2.6 36.1 11.8v18.4L20 39.4 3.9 30.2V11.8z"
        stroke="url(#nx-shell)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity="0.95"
      />

      {/* orbital pass */}
      <ellipse
        cx="20"
        cy="20"
        rx="15.6"
        ry="6"
        stroke="#9c8dff"
        strokeWidth="1.2"
        opacity="0.55"
        transform="rotate(-28 20 20)"
      />

      {/* core */}
      <circle cx="20" cy="20" r="6.4" fill="url(#nx-core)" />
      <circle cx="20" cy="20" r="2.4" fill="#eafcff" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[0.98rem] font-bold tracking-[0.22em] text-ink",
        className,
      )}
    >
      NEXORA
    </span>
  );
}

export default function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <Wordmark />
    </span>
  );
}
