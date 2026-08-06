/**
 * ============================================================
 *  RELEASE CONFIG — the only file you edit to ship a build.
 * ============================================================
 *
 * Nexora is free, so there is no purchase step between the button and the
 * file — the download link below is the whole funnel.
 *
 * `url` accepts either form:
 *
 *   • A path served by this site:  "/downloads/Nexora-Setup-0.1.0.exe"
 *     Drop the installer in `public/downloads/` and it ships with the site.
 *     Check your host's per-file size cap first — Cloudflare Pages rejects
 *     files over 25 MB, which an Electron installer will exceed.
 *
 *   • An absolute link somewhere else, which is the safer default:
 *     GitHub Releases — https://github.com/<you>/<repo>/releases/download/v0.1.0/Nexora-Setup-0.1.0.exe
 *     Cloudflare R2 / S3 / Backblaze — any public object URL.
 *
 * While `url` is empty the whole site switches to a "not released yet" state
 * instead of handing people a dead link.
 */
export const RELEASE = {
  version: "0.1.0",
  channel: "Gen 1",
  releasedOn: "5 August 2026",
  fileName: "Nexora-Setup-0.1.0.exe",
  sizeLabel: "98 MB",

  /**
   * Served from this site's own `public/downloads/`. Swap for an absolute
   * URL if your host rejects a file this size (see the note above).
   */
  url: "/downloads/Nexora-Setup-0.1.0.exe",

  /** Publish this so people can verify the download wasn't tampered with. */
  sha256: "f546f663d06f02622dd653c92983b3523d27b6363425485ea61be85c5931d4e6",

  platform: "Windows 10 (19045+) & Windows 11 · 64-bit",
} as const;

/**
 * A single executable that runs without installing anything.
 *
 * Worth offering prominently: the installer is unsigned, so Windows shows a
 * SmartScreen warning and some people simply stop there. The portable build
 * shows the same warning once but writes nothing to the system, which is an
 * easier thing to say yes to.
 */
export const PORTABLE = {
  fileName: "Nexora-Portable-0.1.0.exe",
  sizeLabel: "98 MB",
  url: "/downloads/Nexora-Portable-0.1.0.exe",
  sha256: "2decd81f99b546b56064cf64335d03cff53a3c3e7e032d22134e83c9f91d9385",
} as const;

export const hasPortable = PORTABLE.url.length > 0;

export const isReleased = RELEASE.url.length > 0;

export const REQUIREMENTS = [
  { label: "OS", value: "Windows 10 build 19045+ or Windows 11" },
  { label: "CPU", value: "64-bit, 4 cores recommended" },
  { label: "Memory", value: "8 GB minimum · 16 GB recommended" },
  { label: "Disk", value: "500 MB, plus space for a local model if you use one" },
  { label: "Network", value: "Only for cloud providers — Ollama runs offline" },
  { label: "GPU", value: "Optional — helps local models, not required" },
] as const;

export const INSTALL_STEPS = [
  {
    title: "Download and run the installer",
    body: "Windows SmartScreen may warn about a new publisher — choose More info → Run anyway.",
  },
  {
    title: "Pick an engine",
    body: "Gemini is free and needs no card. Ollama runs entirely on your PC. Claude is paid but strongest.",
  },
  {
    title: "Choose a workspace folder",
    body: "The crew can read that folder and nothing else. You can change it at any time.",
  },
] as const;

/* ------------------------------------------------------------------ */

const EVENT = "nexora:download";

/** Opens the download sheet from anywhere — no context plumbing needed. */
export function openDownload() {
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onDownloadRequest(handler: () => void) {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
