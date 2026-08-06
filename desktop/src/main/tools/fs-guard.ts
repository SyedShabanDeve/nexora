import { realpathSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { homedir } from "node:os";

/**
 * Path handling for full-machine access.
 *
 * The agents can now reach anywhere on disk, which is the point of the
 * product — but "anywhere" still excludes credential stores. Reading an SSH
 * key or a browser cookie jar has no legitimate use in any task a user would
 * ask for, and those files are exactly what a prompt-injection payload hidden
 * in a document would go after. Blocking them costs nothing real and removes
 * the highest-value exfiltration target.
 *
 * Everything else — every drive, every folder — is allowed, gated at the tool
 * level by approval rather than by path.
 */

/**
 * Written with backslashes because every path is normalised to backslashes
 * before matching — that is what stops a forward-slash path walking straight
 * past the list, and it means one table covers all three platforms.
 */
const DENY_SEGMENTS = [
  // cross-platform dotfile stores
  "\\.ssh",
  "\\.aws",
  "\\.gnupg",
  "\\.kube",
  "\\.docker\\config",

  // Windows
  "appdata\\roaming\\microsoft\\credentials",
  "appdata\\local\\microsoft\\credentials",
  "appdata\\local\\google\\chrome\\user data\\default\\login data",
  "appdata\\local\\google\\chrome\\user data\\default\\cookies",
  "appdata\\local\\microsoft\\edge\\user data\\default\\login data",
  "appdata\\roaming\\mozilla\\firefox\\profiles",
  "\\windows\\system32\\config",

  // macOS — the keychain is the whole ballgame, and the browser stores sit
  // under Application Support rather than AppData
  "\\library\\keychains",
  "\\library\\cookies",
  "\\library\\application support\\google\\chrome\\default\\login data",
  "\\library\\application support\\google\\chrome\\default\\cookies",
  "\\library\\application support\\firefox\\profiles",
  "\\private\\etc\\master.passwd",

  // Linux
  "\\.mozilla\\firefox",
  "\\.config\\google-chrome\\default\\login data",
  "\\.config\\google-chrome\\default\\cookies",
  "\\.local\\share\\keyrings",
  "\\.gnome2\\keyrings",
  "\\etc\\shadow",
];

const DENY_FILENAMES = [
  "id_rsa",
  "id_ed25519",
  "id_ecdsa",
  "credentials",
  "key4.db",
  "logins.json",
  "login data",
  "cookies",
  "sam",
  "security",
  "ntds.dit",
  // macOS keychain files, wherever someone has copied them to
  "login.keychain-db",
  "login.keychain",
  // Linux
  "shadow",
];

/** Nexora's own key store — the agents must never read their way to it. */
const SELF_PROTECTED = ["provider-anthropic.key", "provider-gemini.key"];

export class PathDenied extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PathDenied";
  }
}

function realOrSelf(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    // Doesn't exist yet — writing to a new path is legitimate, so fall back
    // to the lexical form and let the deny checks still run against it.
    return p;
  }
}

/**
 * True when `seg` appears as a whole path component, not merely as a
 * substring. A plain `includes` would refuse a folder called
 * `.sshconfig-notes` because it starts with `.ssh`, and being unable to open
 * your own notes is the kind of false positive that makes people turn a
 * safeguard off.
 */
function containsSegment(path: string, seg: string): boolean {
  return path.includes(`${seg}\\`) || path.endsWith(seg);
}

/**
 * Resolves a model-supplied path to an absolute one, refusing only credential
 * stores. `base` is used to resolve relative paths — it is a convenience
 * anchor, not a boundary.
 */
export function resolvePath(input: string, base: string): string {
  if (typeof input !== "string" || input.trim() === "") {
    throw new PathDenied("A path is required.");
  }

  const expanded = input.startsWith("~")
    ? resolve(homedir(), input.slice(1).replace(/^[\\/]/, ""))
    : input;

  const target = realOrSelf(isAbsolute(expanded) ? expanded : resolve(base, expanded));
  const lower = target.toLowerCase();

  // Normalise separators so a forward-slash path can't slip past the list.
  const normalised = lower.replace(/\//g, "\\");

  if (DENY_SEGMENTS.some((seg) => containsSegment(normalised, seg))) {
    throw new PathDenied(
      "That location holds credentials and is permanently off limits, even with full access enabled.",
    );
  }

  // Split on a backslash, not path.sep — `normalised` has already had every
  // forward slash rewritten, so on macOS and Linux splitting on sep would
  // return the whole path and the filename check would never fire at all.
  const name = normalised.split("\\").pop() ?? "";
  if (DENY_FILENAMES.includes(name) || SELF_PROTECTED.includes(name)) {
    throw new PathDenied(
      "That file holds credentials and is permanently off limits, even with full access enabled.",
    );
  }

  return target;
}

/** Shortens a path for display so logs stay readable. */
export function displayPath(abs: string): string {
  const home = homedir();
  return abs.startsWith(home) ? "~" + abs.slice(home.length) : abs;
}
