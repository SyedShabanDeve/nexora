import { Mail, MapPin, MessageCircle } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { BRAND } from "@/lib/content";
import { openDownload } from "@/lib/download";
import { openLegal, type LegalId } from "@/lib/legal";

type Link =
  | { label: string; href: string }
  | { label: string; action: "download" }
  | { label: string; legal: LegalId };

const COLUMNS: { title: string; links: Link[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "#command-center" },
      { label: "Agent Town", href: "#agent-town" },
      { label: "Live Tasks", href: "#live-tasks" },
      { label: "Download", action: "download" },
    ],
  },
  {
    title: "Capabilities",
    links: [
      { label: "Voice control", href: "#voice" },
      { label: "Files &amp; desktop", href: "#features" },
      { label: "Local & private", href: "#features" },
      { label: "Multi-agent crew", href: "#agent-town" },
      { label: "Urdu / English", href: "#features" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Setup guide", action: "download" },
      { label: "System requirements", action: "download" },
      { label: "FAQ", href: "#faq" },
      { label: "Contact", href: `mailto:${BRAND.email}` },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", legal: "terms" },
      { label: "Privacy", legal: "privacy" },
      { label: "Licence", legal: "licence" },
    ],
  },
];

const LINK_CLASS =
  "cursor-pointer text-left text-[0.85rem] text-ink-dim transition-colors duration-200 hover:text-ice-300";

function FooterLink({ link }: { link: Link }) {
  if ("action" in link) {
    return (
      <button onClick={openDownload} className={LINK_CLASS}>
        {link.label}
      </button>
    );
  }
  if ("legal" in link) {
    return (
      <button onClick={() => openLegal(link.legal)} className={LINK_CLASS}>
        {link.label}
      </button>
    );
  }
  return (
    <a href={link.href} className={LINK_CLASS}>
      {link.label}
    </a>
  );
}

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/[0.06] bg-abyss px-5 pt-20 pb-10 sm:px-8">
      {/* horizon glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[52rem] -translate-x-1/2 rounded-full bg-ice-500/[0.07] blur-[110px]"
      />

      <div className="relative mx-auto grid w-full max-w-6xl gap-14 lg:grid-cols-[1.4fr_2.6fr]">
        <div>
          <a href="#top" className="flex items-center gap-2.5" aria-label="Nexora home">
            <LogoMark />
            <Wordmark />
          </a>
          <p className="mt-5 max-w-xs text-[0.9rem] leading-relaxed text-muted">
            The sci-fi desktop experience for Windows and macOS. Turn an ordinary PC into
            an interface that listens, moves, and feels alive — the kind you've
            only seen in films.
          </p>

          <div className="mt-6 space-y-2.5 text-[0.82rem] text-faint">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-px h-3.5 w-3.5 shrink-0" />
              {BRAND.location}
            </p>
            <a
              href={`mailto:${BRAND.email}`}
              className="flex items-center gap-2.5 transition-colors hover:text-ice-300"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              {BRAND.email}
            </a>
            {BRAND.whatsapp && (
              <a
                href={`https://wa.me/${BRAND.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 transition-colors hover:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                WhatsApp support
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="kicker mb-4 text-faint">{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="relative mx-auto mt-16 flex w-full max-w-6xl flex-col gap-3 border-t border-white/[0.06] pt-7 text-[0.76rem] text-faint sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {BRAND.year} {BRAND.name}. All rights reserved.
        </p>
        <p className="flex items-center gap-2">
          Crafted for Windows 10 &amp; 11 · macOS 12+
          <span className="text-faint/50">·</span>
          <span className="inline-flex items-center gap-1.5 text-ink-dim">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            All systems operational
          </span>
        </p>
      </div>
    </footer>
  );
}
