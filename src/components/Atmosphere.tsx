import { useEffect, useState } from "react";
import { m, useScroll, useSpring } from "motion/react";

const SECTIONS = [
  { id: "top", label: "Home" },
  { id: "command-center", label: "Command Center" },
  { id: "agent-town", label: "Agent Town" },
  { id: "live-tasks", label: "Live Tasks" },
  { id: "voice", label: "Voice" },
  { id: "features", label: "Capabilities" },
  { id: "get-it", label: "Get it free" },
  { id: "faq", label: "FAQ" },
];

/**
 * Fixed rail on the right edge: one tick per section, filled by scroll
 * position. Doubles as navigation without adding another visible menu.
 */
function ScrollRail() {
  const [active, setActive] = useState("top");

  useEffect(() => {
    const targets = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!targets.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      aria-label="Section navigation"
      className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {SECTIONS.map((s) => {
        const on = active === s.id;
        return (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="group flex items-center gap-2.5"
            aria-current={on ? "true" : undefined}
          >
            <span
              className={`font-mono text-[0.58rem] tracking-[0.16em] uppercase transition-all duration-300 ${
                on
                  ? "text-ice-300 opacity-100"
                  : "text-faint opacity-0 group-hover:opacity-100"
              }`}
            >
              {s.label}
            </span>
            <span
              className={`h-px transition-all duration-300 ${
                on
                  ? "w-7 bg-ice-400 shadow-[0_0_8px_0_var(--color-ice-400)]"
                  : "w-3.5 bg-white/20 group-hover:w-5 group-hover:bg-white/40"
              }`}
            />
          </a>
        );
      })}
    </nav>
  );
}

/** Top-edge scroll progress bar. */
function ProgressBar() {
  const { scrollYProgress } = useScroll();
  const width = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });
  return (
    <m.div
      aria-hidden
      style={{ scaleX: width }}
      className="fixed inset-x-0 top-0 z-[60] h-px origin-left bg-gradient-to-r from-ice-400 via-vio-400 to-ice-400"
    />
  );
}

/**
 * Film grain + vignette. A pure-CSS SVG noise tile, so it costs one
 * composited layer and no image request.
 */
function Grain() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70]">
      <div
        className="absolute -inset-[50%] animate-grain opacity-[0.16] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}

export default function Atmosphere() {
  return (
    <>
      <ProgressBar />
      <ScrollRail />
      <Grain />
    </>
  );
}
