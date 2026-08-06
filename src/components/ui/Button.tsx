import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "signal";
type Size = "sm" | "md" | "lg";

const base =
  "group relative inline-flex items-center justify-center gap-2 rounded-full font-medium " +
  "whitespace-nowrap transition-all duration-300 ease-out select-none cursor-pointer " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-void";

const variants: Record<Variant, string> = {
  // Light-on-dark pill — the single loudest element on any given screen.
  primary:
    "bg-ink text-void hover:bg-white " +
    "hover:shadow-[0_8px_40px_-6px_rgba(69,217,248,0.45)] hover:-translate-y-0.5",
  // Etched glass — sits beside primary without competing.
  ghost:
    "glass hairline text-ink hover:hairline-strong hover:-translate-y-0.5 " +
    "hover:shadow-[0_8px_30px_-10px_rgba(255,255,255,0.22)]",
  // Reserved for commerce (pricing CTA only).
  signal:
    "bg-gradient-to-r from-ice-500 to-vio-500 text-void font-semibold " +
    "hover:shadow-[0_10px_46px_-8px_rgba(69,217,248,0.6)] hover:-translate-y-0.5",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.8rem]",
  md: "h-11 px-6 text-[0.875rem]",
  lg: "h-[3.25rem] px-8 text-[0.95rem]",
};

type Props = {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

export default function Button({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
  onClick,
}: Props) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      onClick={onClick}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      className={cn(base, variants[variant], sizes[size], className)}
    >
      {children}
    </a>
  );
}
