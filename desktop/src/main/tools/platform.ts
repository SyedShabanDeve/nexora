import { platform } from "node:os";

/**
 * The few places the tool layer genuinely differs per OS.
 *
 * Everything else — reading, writing, globbing — goes through node:fs and is
 * portable already. Only three things aren't: how you start an application,
 * how you list disks, and what the file manager is called. Keeping them here
 * means the tool descriptions the model reads say "Finder" on a Mac instead of
 * confidently talking about Explorer on a machine that has none.
 */

const os = platform();

export const IS_WINDOWS = os === "win32";
export const IS_MAC = os === "darwin";

/** What the user calls their file manager, for tool text and results. */
export const FILE_MANAGER = IS_WINDOWS ? "Explorer" : IS_MAC ? "Finder" : "your file manager";

/** The OS name as it should appear in a sentence. */
export const OS_NAME = IS_WINDOWS ? "Windows" : IS_MAC ? "macOS" : "Linux";

/** The shell `run_command` hands things to. */
export const SHELL_NAME = IS_WINDOWS ? "Windows shell" : "shell";

/**
 * Builds the command that starts an application by name.
 *
 * Windows has `start`, a cmd builtin that resolves app names against the
 * registry's App Paths. macOS has `open -a`, which searches /Applications.
 * Linux has neither, so the name is treated as an executable on PATH.
 */
export function launchCommand(name: string, args?: string): string {
  const extra = args?.trim() ?? "";

  if (IS_WINDOWS) {
    // The empty "" is the window title `start` would otherwise steal the
    // quoted app name for.
    return `start "" "${name}" ${extra}`.trim();
  }
  if (IS_MAC) {
    // --args passes the rest to the app rather than to `open` itself.
    return extra ? `open -a "${name}" --args ${extra}` : `open -a "${name}"`;
  }
  return `"${name}" ${extra}`.trim();
}

/**
 * Lists mounted volumes with their free space. Returns null where there is
 * no dependable command — a missing drive list is not worth failing over.
 */
export function drivesCommand(): string | null {
  if (IS_WINDOWS) return "wmic logicaldisk get caption,freespace,size";
  return "df -h";
}
