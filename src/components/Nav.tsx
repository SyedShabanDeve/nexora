import { useEffect, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowRight, Menu, X } from "lucide-react";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import { openDownload } from "@/lib/download";
import { cn } from "@/lib/utils";

const LINKS = [
  { label: "Command Center", href: "#command-center" },
  { label: "Agent Town", href: "#agent-town" },
  { label: "Features", href: "#features" },
  { label: "Get it free", href: "#get-it" },
  { label: "FAQ", href: "#faq" },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Freeze the page behind the mobile sheet.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4">
        <m.nav
          initial={{ y: -28, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          className={cn(
            "flex w-full max-w-5xl items-center justify-between rounded-full py-2 pr-2 pl-4 transition-all duration-500",
            scrolled
              ? "glass hairline shadow-[0_10px_40px_-16px_rgba(0,0,0,0.9)]"
              : "bg-transparent",
          )}
        >
          <a href="#top" aria-label="Nexora home" className="shrink-0">
            <Logo />
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="relative rounded-full px-3.5 py-2 text-[0.82rem] text-ink-dim transition-colors duration-200 hover:text-ink"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <Button href="#download" size="sm" className="hidden sm:inline-flex" onClick={(e) => { e.preventDefault(); openDownload(); }}>
              Download free
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Button>
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className="glass hairline flex h-9 w-9 items-center justify-center rounded-full text-ink lg:hidden"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </m.nav>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-void/95 px-6 pt-28 backdrop-blur-2xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {LINKS.map((l, i) => (
                <m.li
                  key={l.href}
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 * i + 0.08, duration: 0.4 }}
                >
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block border-b border-white/5 py-5 font-display text-2xl tracking-tight text-ink"
                  >
                    {l.label}
                  </a>
                </m.li>
              ))}
            </ul>
            <Button href="#download" size="lg" className="mt-8 w-full" onClick={(e) => { e.preventDefault(); openDownload(); setOpen(false); }}>
              Download free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
