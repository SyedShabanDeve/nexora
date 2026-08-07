/**
 * The Nexora mark — the same geometry as the site favicon and the desktop
 * icon, authored on a 40×40 grid.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="nx-shell" x1="0" y1="4" x2="0" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#b3f2ff" />
          <stop offset="1" stopColor="#7c66f5" />
        </linearGradient>
        <radialGradient id="nx-core">
          <stop stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#16bfe4" stopOpacity="0.5" />
          <stop offset="1" stopColor="#16bfe4" stopOpacity="0" />
        </radialGradient>
      </defs>

      <polygon
        points="20,4.6 33.9,12.6 33.9,28.4 20,36.4 6.1,28.4 6.1,12.6"
        fill="none"
        stroke="url(#nx-shell)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="13.5"
        ry="5.2"
        fill="none"
        stroke="#9c8dff"
        strokeOpacity="0.6"
        strokeWidth="1.3"
        transform="rotate(-28 20 20)"
      />
      <circle cx="20" cy="20" r="6.5" fill="url(#nx-core)" />
      <circle cx="20" cy="20" r="2.4" fill="#eafcff" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-display text-[0.95rem] font-bold tracking-[0.28em] text-ink ${className}`}
    >
      NEXORA
    </span>
  );
}
