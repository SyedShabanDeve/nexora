/**
 * ============================================================
 *  RELEASE CONFIG — the only file you edit to ship a build.
 * ============================================================
 *
 * Nexora is free, so there is nothing between the button and the file.
 *
 * Builds are published as GitHub Release assets rather than shipped inside
 * this site. Two reasons, both practical: an Electron installer is ~98 MB,
 * which is over Cloudflare Pages' 25 MB per-file cap and GitHub's 100 MB git
 * limit; and the release workflow (.github/workflows/release.yml) uploads
 * them there automatically, so nobody has to remember to copy a file.
 *
 * To ship a new version:
 *   1. bump `version` here and in desktop/package.json
 *   2. git tag v0.2.0 && git push origin v0.2.0
 *   3. the workflow builds Windows and macOS, and opens a draft release
 *   4. publish the draft — these links start working the moment you do
 *
 * While `isReleased` is false the whole site switches to a "not out yet"
 * state instead of handing people a dead link.
 */

const REPO = "SyedShabanDeve/nexora";

export const RELEASE = {
  version: "0.1.0",
  channel: "Gen 1",
  releasedOn: "August 2026",
  platform: "Windows 10 (19045+) · Windows 11 · macOS 12+ · Android 6+",
} as const;

const asset = (file: string) =>
  `https://github.com/${REPO}/releases/download/v${RELEASE.version}/${file}`;

/**
 * Flip to false to put the site back into "not released yet" mode — useful
 * between bumping the version here and actually publishing the draft.
 */
export const isReleased = true;

export type Build = {
  id: string;
  label: string;
  note: string;
  fileName: string;
  url: string;
  sizeLabel: string;
};

export const WINDOWS_BUILDS: Build[] = [
  {
    id: "win-installer",
    label: "Windows installer",
    note: "Start menu shortcut, uninstaller, the usual.",
    fileName: `Nexora-Setup-${RELEASE.version}.exe`,
    url: asset(`Nexora-Setup-${RELEASE.version}.exe`),
    sizeLabel: "98 MB",
  },
  {
    id: "win-portable",
    // Worth offering prominently: the installer is unsigned, so Windows shows
    // a SmartScreen warning and some people stop right there. The portable
    // build shows the same warning once but writes nothing to the system,
    // which is an easier thing to say yes to.
    label: "Windows portable",
    note: "One file, no install, writes nothing to the system.",
    fileName: `Nexora-Portable-${RELEASE.version}.exe`,
    url: asset(`Nexora-Portable-${RELEASE.version}.exe`),
    sizeLabel: "98 MB",
  },
];

/**
 * The phone build is conversation and voice only — it cannot reach your files
 * or your PC. Said here, on the button, and in the app itself, because a
 * download that turns out to do a third of what you expected is worse than
 * one you skipped.
 */
export const ANDROID_BUILDS: Build[] = [
  {
    id: "android",
    label: "Android",
    note: "Talk to the crew anywhere. No PC access.",
    fileName: `Nexora-${RELEASE.version}.apk`,
    url: asset(`Nexora-${RELEASE.version}.apk`),
    sizeLabel: "3.2 MB",
  },
];

export const MAC_BUILDS: Build[] = [
  {
    id: "mac-arm",
    label: "macOS · Apple Silicon",
    note: "M1 and later.",
    fileName: `Nexora-${RELEASE.version}-arm64.dmg`,
    url: asset(`Nexora-${RELEASE.version}-arm64.dmg`),
    sizeLabel: "~105 MB",
  },
  {
    id: "mac-intel",
    label: "macOS · Intel",
    note: "2020 and earlier Macs.",
    fileName: `Nexora-${RELEASE.version}-x64.dmg`,
    url: asset(`Nexora-${RELEASE.version}-x64.dmg`),
    sizeLabel: "~105 MB",
  },
];

/**
 * Every build is checksummed by the release workflow into one file. Linking
 * to it beats hardcoding a hash here: the hash of a build made on a CI
 * runner is not the hash of one made on someone's laptop, and a stale number
 * on this page would tell people a perfectly good download was tampered with.
 */
export const CHECKSUMS_URL = asset("SHA256SUMS.txt");

/** The primary button — what most visitors want, without choosing. */
export const PRIMARY_BUILD = WINDOWS_BUILDS[0];

/**
 * Rough guess at what the visitor is running, used only to reorder the list.
 * Wrong guesses cost nothing — every build stays visible either way.
 */
export function detectPlatform(): "windows" | "mac" | "android" | "other" {
  if (typeof navigator === "undefined") return "windows";
  const ua = navigator.userAgent;
  // Android before Mac: Android UA strings contain "Linux", not "Mac", but
  // checking it first keeps the order obvious rather than incidental.
  if (/Android/i.test(ua)) return "android";
  if (/Mac/i.test(ua)) return "mac";
  if (/Win/i.test(ua)) return "windows";
  return "other";
}

export const REQUIREMENTS = [
  { label: "OS", value: "Windows 10 build 19045+, Windows 11, macOS 12+, or Android 6+" },
  { label: "CPU", value: "64-bit, 4 cores recommended" },
  { label: "Memory", value: "8 GB minimum · 16 GB recommended" },
  { label: "Disk", value: "500 MB on desktop, 3 MB on Android — plus space for a local model if you use one" },
  { label: "Network", value: "Only for cloud providers — Ollama runs offline" },
  { label: "GPU", value: "Optional — helps local models, not required" },
] as const;

export const INSTALL_STEPS = [
  {
    title: "Download and run it",
    body: "Windows SmartScreen warns about a new publisher — choose More info → Run anyway. On macOS, run `xattr -cr /Applications/Nexora.app` once after dragging it across. On Android, allow installs from your browser when it asks.",
  },
  {
    title: "Pick an engine",
    body: "Gemini is free and needs no card. Ollama runs entirely on your PC. Claude is paid but strongest.",
  },
  {
    title: "Choose a starting folder",
    body: "On desktop only. It anchors relative paths — anything that changes your machine asks you first, every time. The phone build has no file access at all, so it skips this.",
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
