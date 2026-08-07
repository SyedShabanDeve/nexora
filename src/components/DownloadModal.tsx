import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Apple, Download, ExternalLink, Monitor, Smartphone, X } from "lucide-react";
import {
  ANDROID_BUILDS,
  CHECKSUMS_URL,
  INSTALL_STEPS,
  MAC_BUILDS,
  PRIMARY_BUILD,
  RELEASE,
  REQUIREMENTS,
  WINDOWS_BUILDS,
  detectPlatform,
  isReleased,
  onDownloadRequest,
  type Build,
} from "@/lib/download";
import { openLegal } from "@/lib/legal";
import { LogoMark } from "@/components/ui/Logo";

function BuildRow({ build, primary }: { build: Build; primary?: boolean }) {
  if (primary) {
    return (
      <a
        href={build.url}
        className="group flex h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-ice-500 to-vio-500 font-semibold text-void transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_46px_-8px_rgba(69,217,248,0.6)]"
      >
        <Download className="h-4 w-4" />
        {build.fileName}
      </a>
    );
  }

  return (
    <a
      href={build.url}
      className="hairline flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[0.82rem] font-medium text-ink">{build.label}</p>
        <p className="mt-0.5 truncate text-[0.72rem] text-muted">{build.note}</p>
      </div>
      <span className="shrink-0 font-mono text-[0.62rem] text-faint">
        {build.sizeLabel}
      </span>
      <Download className="h-3.5 w-3.5 shrink-0 text-ice-400" />
    </a>
  );
}

function PlatformGroup({
  title,
  icon,
  builds,
}: {
  title: string;
  icon: React.ReactNode;
  builds: Build[];
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 font-mono text-[0.6rem] tracking-[0.14em] text-faint uppercase">
        {icon}
        {title}
      </p>
      <div className="mt-2 space-y-1.5">
        {builds.map((b) => (
          <BuildRow key={b.id} build={b} />
        ))}
      </div>
    </div>
  );
}

export default function DownloadModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => onDownloadRequest(() => setOpen(true)), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Lead with whatever the visitor is most likely running.
  const platform = useMemo(() => detectPlatform(), []);
  const primary =
    platform === "mac"
      ? MAC_BUILDS[0]
      : platform === "android"
        ? ANDROID_BUILDS[0]
        : PRIMARY_BUILD;

  const rest = [...WINDOWS_BUILDS, ...MAC_BUILDS, ...ANDROID_BUILDS].filter(
    (b) => b.id !== primary.id,
  );

  const otherWindows = rest.filter((b) => b.id.startsWith("win"));
  const otherMac = rest.filter((b) => b.id.startsWith("mac"));
  const otherAndroid = rest.filter((b) => b.id.startsWith("android"));

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-void/85 p-4 backdrop-blur-xl sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Download Nexora"
        >
          <m.div
            initial={{ opacity: 0, y: 30, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="hairline relative max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-2xl bg-abyss shadow-[0_50px_140px_-30px_rgba(0,0,0,1)]"
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute top-4 right-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/[0.05] text-ink-dim transition-colors hover:bg-white/10 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>

            {/* header */}
            <div className="border-b border-white/[0.06] bg-white/[0.02] px-6 py-6">
              <LogoMark className="h-9 w-9" />
              <h2 className="mt-4 font-display text-[1.4rem] font-bold tracking-tight text-ink">
                {isReleased ? "Download Nexora" : "Nexora isn't out yet"}
              </h2>
              <p className="mt-1.5 text-[0.85rem] leading-relaxed text-muted">
                {isReleased
                  ? "Free. No account, no licence key, no seat limit."
                  : "The Gen 1 build hasn't been published yet. It will be free when it lands — check back shortly."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 font-mono text-[0.6rem] tracking-[0.14em] text-faint uppercase">
                <span className="hairline rounded-md px-2 py-1">
                  v{RELEASE.version} · {RELEASE.channel}
                </span>
                <span className="hairline rounded-md px-2 py-1">
                  {RELEASE.releasedOn}
                </span>
                <span className="hairline rounded-md px-2 py-1">Open source</span>
              </div>
            </div>

            {/* action */}
            <div className="px-6 py-6">
              {isReleased ? (
                <BuildRow build={primary} primary />
              ) : (
                <div className="hairline flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-full bg-white/[0.03] text-[0.88rem] font-medium text-muted">
                  Build not published yet
                </div>
              )}

              {isReleased && (
                <div className="mt-5 space-y-5">
                  {otherWindows.length > 0 && (
                    <PlatformGroup
                      title="Windows"
                      icon={<Monitor className="h-3 w-3" />}
                      builds={otherWindows}
                    />
                  )}
                  {otherMac.length > 0 && (
                    <PlatformGroup
                      title="macOS"
                      icon={<Apple className="h-3 w-3" />}
                      builds={otherMac}
                    />
                  )}
                  {otherAndroid.length > 0 && (
                    <PlatformGroup
                      title="Android"
                      icon={<Smartphone className="h-3 w-3" />}
                      builds={otherAndroid}
                    />
                  )}
                </div>
              )}

              <p className="mt-4 text-center font-mono text-[0.6rem] tracking-[0.12em] text-faint">
                {RELEASE.platform}
              </p>

              {isReleased && (
                <p className="mt-3 rounded-lg border border-amber-glow/20 bg-amber-glow/[0.05] px-3 py-2 text-[0.72rem] leading-relaxed text-amber-glow/90">
                  Builds aren't code-signed — we haven't bought a certificate.
                  Windows shows a SmartScreen warning: choose{" "}
                  <strong>More info → Run anyway</strong>. macOS quarantines
                  it: run{" "}
                  <code className="font-mono text-[0.68rem]">
                    xattr -cr /Applications/Nexora.app
                  </code>{" "}
                  once. Verify the checksums if you'd rather be sure than trust
                  us.
                </p>
              )}

              <div className="mt-3 flex flex-wrap justify-center gap-4 text-[0.72rem]">
                {isReleased && (
                  <a
                    href={CHECKSUMS_URL}
                    className="flex cursor-pointer items-center gap-1 text-ice-400 underline underline-offset-2"
                  >
                    Checksums
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <button
                  onClick={() => openLegal("licence")}
                  className="cursor-pointer text-ice-400 underline underline-offset-2"
                >
                  Licence
                </button>
                <button
                  onClick={() => openLegal("privacy")}
                  className="cursor-pointer text-ice-400 underline underline-offset-2"
                >
                  Privacy
                </button>
              </div>

              {/* steps */}
              <div className="mt-7">
                <p className="kicker text-faint">After you download</p>
                <ol className="mt-4 space-y-4">
                  {INSTALL_STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-3">
                      <span className="hairline mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[0.65rem] text-ice-300">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-[0.85rem] font-medium text-ink">
                          {s.title}
                        </p>
                        <p className="mt-0.5 text-[0.78rem] leading-relaxed text-muted">
                          {s.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* requirements */}
              <div className="mt-7 border-t border-white/[0.06] pt-6">
                <p className="kicker text-faint">System requirements</p>
                <dl className="mt-4 space-y-2">
                  {REQUIREMENTS.map((r) => (
                    <div key={r.label} className="flex gap-3 text-[0.78rem]">
                      <dt className="w-16 shrink-0 font-mono text-[0.62rem] tracking-[0.12em] text-faint uppercase">
                        {r.label}
                      </dt>
                      <dd className="text-ink-dim">{r.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
