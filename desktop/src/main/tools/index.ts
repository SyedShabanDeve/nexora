import { exec } from "node:child_process";
import { promisify } from "node:util";
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";
import { cpus, freemem, homedir, platform, release, totalmem } from "node:os";
import { shell } from "electron";
import type { ToolSpec } from "../providers/types";
import { displayPath, resolvePath } from "./fs-guard";
import {
  FILE_MANAGER,
  IS_WINDOWS,
  OS_NAME,
  SHELL_NAME,
  drivesCommand,
  launchCommand,
} from "./platform";

const run = promisify(exec);

/**
 * Full-machine tool surface.
 *
 * Reads happen freely. Anything that changes the machine — writing, deleting,
 * moving, launching, running a command — goes through `confirm` first, because
 * every argument here is model output and model output is untrusted: a
 * poisoned document an agent reads can try to talk it into `rm -rf`. The gate
 * is what makes broad access survivable rather than reckless.
 */

/** What a tool asks for; the runtime stamps on the id and agent. */
export type ApprovalAsk = {
  action: string;
  target: string;
  detail?: string;
  danger: "low" | "high";
};

export type ToolContext = {
  /** Anchor for relative paths — a convenience, not a boundary. */
  workspaceRoot: string;
  onCall: (label: string, detail: string) => string;
  onResult: (taskId: string, ok: boolean, detail?: string) => void;
  /** Resolves true when the user allows the action. */
  confirm: (request: ApprovalAsk) => Promise<boolean>;
};

const MAX_READ_BYTES = 512 * 1024;
const MAX_MATCHES = 80;
const MAX_ENTRIES = 500;
const COMMAND_TIMEOUT_MS = 60_000;

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "out", "build", ".cache",
  "$RECYCLE.BIN", "System Volume Information", "AppData", "Windows",
  "Program Files", "Program Files (x86)", "ProgramData",
]);

const TEXT_EXT = new Set([
  ".txt", ".md", ".markdown", ".json", ".jsonc", ".yaml", ".yml", ".toml",
  ".ini", ".cfg", ".conf", ".log", ".csv", ".tsv", ".xml", ".html", ".htm",
  ".css", ".scss", ".js", ".jsx", ".ts", ".tsx", ".py", ".rb", ".go", ".rs",
  ".java", ".c", ".h", ".cpp", ".cs", ".php", ".sh", ".ps1", ".bat", ".sql",
  ".env", ".gitignore", ".editorconfig", ".srt", ".vtt",
]);

function isProbablyText(path: string): boolean {
  const ext = extname(path).toLowerCase();
  return ext === "" || TEXT_EXT.has(ext);
}

async function walk(
  root: string,
  maxDepth: number,
  onFile: (abs: string) => void,
  budget = { left: 6000 },
  depth = 0,
): Promise<void> {
  if (depth > maxDepth || budget.left <= 0) return;
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (budget.left <= 0) return;
    if (entry.name.startsWith(".") && entry.isDirectory()) continue;
    if (SKIP_DIRS.has(entry.name)) continue;
    const abs = join(root, entry.name);
    if (entry.isDirectory()) {
      await walk(abs, maxDepth, onFile, budget, depth + 1);
    } else if (entry.isFile()) {
      budget.left -= 1;
      onFile(abs);
    }
  }
}

function globToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, " ")
    .replace(/\*/g, "[^/\\\\]*")
    .replace(/ /g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i");
}

/* ------------------------------------------------------------------ */

export function buildTools(ctx: ToolContext) {
  const at = (p?: string) => resolvePath(p ?? ctx.workspaceRoot, ctx.workspaceRoot);
  const show = displayPath;

  function tracked<T extends Record<string, unknown>>(
    label: (input: T) => string,
    detail: (input: T) => string,
    body: (input: T) => Promise<string>,
  ): (raw: Record<string, unknown>) => Promise<string> {
    return async (raw): Promise<string> => {
      const input = raw as T;
      const taskId = ctx.onCall(label(input), detail(input));
      try {
        const out = await body(input);
        ctx.onResult(taskId, true);
        return out;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        ctx.onResult(taskId, false, message);
        return `Error: ${message}`;
      }
    };
  }

  /* ---------------- reading ---------------- */

  const readFileTool: ToolSpec = {
    name: "read_file",
    description:
      "Read a text file from anywhere on this computer. Use this before answering any question about file contents — never guess. Returns the file with 1-based line numbers.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Absolute path, or relative to the working folder." },
        max_lines: { type: "integer", description: "Stop after this many lines. Defaults to 500." },
      },
      required: ["path"],
      additionalProperties: false,
    },
    run: tracked<{ path: string; max_lines?: number }>(
      () => "Reading file",
      (i) => i.path,
      async ({ path, max_lines }) => {
        const abs = at(path);
        const info = await stat(abs);
        if (info.isDirectory()) return `${show(abs)} is a folder — use list_directory.`;
        if (info.size > MAX_READ_BYTES) {
          return `${show(abs)} is ${(info.size / 1024).toFixed(0)} KB, over the ${MAX_READ_BYTES / 1024} KB limit. Use search_files to find the part you need.`;
        }
        if (!isProbablyText(abs)) {
          return `${show(abs)} isn't a text file (${extname(abs) || "no extension"}).`;
        }
        const raw = await readFile(abs, "utf8");
        const limit = Math.min(max_lines ?? 500, 3000);
        const lines = raw.split(/\r?\n/);
        const shown = lines.slice(0, limit);
        const numbered = shown.map((l, i) => `${i + 1}\t${l}`).join("\n");
        const omitted = lines.length - shown.length;
        return omitted > 0 ? `${numbered}\n… ${omitted} more lines.` : numbered;
      },
    ),
  };

  const listDirectoryTool: ToolSpec = {
    name: "list_directory",
    description:
      "List a folder's contents with sizes and dates. Start here to orient yourself anywhere on the machine.",
    parameters: {
      type: "object",
      properties: { path: { type: "string", description: "Folder to list." } },
      required: [],
      additionalProperties: false,
    },
    run: tracked<{ path?: string }>(
      () => "Listing folder",
      (i) => i.path ?? "working folder",
      async ({ path }) => {
        const abs = at(path);
        const entries = await readdir(abs, { withFileTypes: true });
        if (entries.length === 0) return `${show(abs)} is empty.`;

        const rows: string[] = [];
        for (const entry of entries.slice(0, MAX_ENTRIES)) {
          if (entry.isDirectory()) {
            rows.push(`DIR   ${entry.name}/`);
            continue;
          }
          try {
            const info = await stat(join(abs, entry.name));
            rows.push(
              `${(info.size / 1024).toFixed(1).padStart(9)} KB  ${info.mtime.toISOString().slice(0, 10)}  ${entry.name}`,
            );
          } catch {
            rows.push(`      ?      ${entry.name}`);
          }
        }
        const extra = entries.length - MAX_ENTRIES;
        return `${show(abs)} — ${entries.length} entries\n${rows.join("\n")}${extra > 0 ? `\n… ${extra} more.` : ""}`;
      },
    ),
  };

  const globFilesTool: ToolSpec = {
    name: "glob_files",
    description:
      "Find files by name pattern under a folder. Supports * (within a segment), ** (across folders) and ?.",
    parameters: {
      type: "object",
      properties: {
        pattern: { type: "string", description: 'e.g. "*.pdf" or "**/invoice*.xlsx"' },
        path: { type: "string", description: "Folder to search under." },
        max_depth: { type: "integer", description: "Folder depth. Defaults to 6." },
      },
      required: ["pattern"],
      additionalProperties: false,
    },
    run: tracked<{ pattern: string; path?: string; max_depth?: number }>(
      () => "Finding files",
      (i) => i.pattern,
      async ({ pattern, path, max_depth }) => {
        const abs = at(path);
        const re = globToRegExp(
          pattern.includes("/") || pattern.includes("\\") ? pattern : `**/${pattern}`,
        );
        const hits: string[] = [];
        await walk(abs, Math.min(max_depth ?? 6, 12), (file) => {
          const rel = relative(abs, file).replace(/\\/g, "/");
          if (hits.length < MAX_MATCHES && re.test(rel)) hits.push(rel);
        });
        return hits.length === 0
          ? `No files matching "${pattern}" under ${show(abs)}.`
          : `${hits.length} match(es) under ${show(abs)}:\n${hits.join("\n")}`;
      },
    ),
  };

  const searchFilesTool: ToolSpec = {
    name: "search_files",
    description:
      "Search file contents for a regular expression, returning matching lines with file and line number.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Regular expression." },
        path: { type: "string", description: "Folder to search under." },
        file_pattern: { type: "string", description: 'Only search files matching this glob.' },
      },
      required: ["query"],
      additionalProperties: false,
    },
    run: tracked<{ query: string; path?: string; file_pattern?: string }>(
      () => "Searching contents",
      (i) => i.query,
      async ({ query, path, file_pattern }) => {
        const abs = at(path);
        let re: RegExp;
        try {
          re = new RegExp(query, "i");
        } catch {
          return `"${query}" is not a valid regular expression.`;
        }
        const nameRe = file_pattern ? globToRegExp(`**/${file_pattern}`) : null;

        const candidates: string[] = [];
        await walk(abs, 8, (file) => {
          if (!isProbablyText(file)) return;
          const rel = relative(abs, file).replace(/\\/g, "/");
          if (nameRe && !nameRe.test(rel)) return;
          candidates.push(file);
        });

        const out: string[] = [];
        for (const file of candidates) {
          if (out.length >= MAX_MATCHES) break;
          try {
            const info = await stat(file);
            if (info.size > MAX_READ_BYTES) continue;
            const rel = relative(abs, file).replace(/\\/g, "/");
            (await readFile(file, "utf8")).split(/\r?\n/).forEach((line, i) => {
              if (out.length < MAX_MATCHES && re.test(line)) {
                out.push(`${rel}:${i + 1}: ${line.trim().slice(0, 200)}`);
              }
            });
          } catch {
            /* unreadable — skip */
          }
        }
        return out.length === 0
          ? `No matches for /${query}/ in ${candidates.length} file(s).`
          : `${out.length} match(es) across ${candidates.length} file(s):\n${out.join("\n")}`;
      },
    ),
  };

  /* ---------------- writing (gated) ---------------- */

  const writeFileTool: ToolSpec = {
    name: "write_file",
    description:
      "Create a file, or replace an existing one entirely. Overwriting asks the user first. To change part of a file, prefer edit_file.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Where to write." },
        content: { type: "string", description: "Full file contents." },
      },
      required: ["path", "content"],
      additionalProperties: false,
    },
    run: tracked<{ path: string; content: string }>(
      () => "Writing file",
      (i) => i.path,
      async ({ path, content }) => {
        const abs = at(path);
        const exists = existsSync(abs);
        const allowed = await ctx.confirm({
          action: exists ? "Overwrite file" : "Create file",
          target: show(abs),
          detail: `${content.length} characters`,
          danger: exists ? "high" : "low",
        });
        if (!allowed) return "The user declined that write.";

        await mkdir(dirname(abs), { recursive: true });
        await writeFile(abs, content, "utf8");
        return `${exists ? "Overwrote" : "Created"} ${show(abs)} (${content.length} chars).`;
      },
    ),
  };

  const editFileTool: ToolSpec = {
    name: "edit_file",
    description:
      "Replace an exact string in a file. The old text must appear exactly once — read the file first to be sure.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string" },
        old_text: { type: "string", description: "Exact text to replace, including indentation." },
        new_text: { type: "string", description: "Replacement text." },
      },
      required: ["path", "old_text", "new_text"],
      additionalProperties: false,
    },
    run: tracked<{ path: string; old_text: string; new_text: string }>(
      () => "Editing file",
      (i) => i.path,
      async ({ path, old_text, new_text }) => {
        const abs = at(path);
        const original = await readFile(abs, "utf8");
        const count = original.split(old_text).length - 1;
        if (count === 0) return `That exact text isn't in ${show(abs)}. Read it again.`;
        if (count > 1) return `That text appears ${count} times in ${show(abs)}. Include more surrounding context to make it unique.`;

        const allowed = await ctx.confirm({
          action: "Edit file",
          target: show(abs),
          detail: `${old_text.slice(0, 60).replace(/\s+/g, " ")}… → ${new_text.slice(0, 60).replace(/\s+/g, " ")}…`,
          danger: "low",
        });
        if (!allowed) return "The user declined that edit.";

        await writeFile(abs, original.replace(old_text, new_text), "utf8");
        return `Edited ${show(abs)}.`;
      },
    ),
  };

  const moveFileTool: ToolSpec = {
    name: "move_file",
    description: "Move or rename a file or folder.",
    parameters: {
      type: "object",
      properties: {
        from: { type: "string" },
        to: { type: "string" },
      },
      required: ["from", "to"],
      additionalProperties: false,
    },
    run: tracked<{ from: string; to: string }>(
      () => "Moving",
      (i) => `${basename(i.from)} → ${basename(i.to)}`,
      async ({ from, to }) => {
        const src = at(from);
        const dst = at(to);
        const overwrite = existsSync(dst);
        const allowed = await ctx.confirm({
          action: overwrite ? "Move (overwrites destination)" : "Move",
          target: `${show(src)} → ${show(dst)}`,
          danger: overwrite ? "high" : "low",
        });
        if (!allowed) return "The user declined that move.";

        await mkdir(dirname(dst), { recursive: true });
        await rename(src, dst);
        return `Moved to ${show(dst)}.`;
      },
    ),
  };

  const deletePathTool: ToolSpec = {
    name: "delete_path",
    description:
      "Delete a file or folder. Always asks the user first. Deleting a folder removes everything inside it.",
    parameters: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false,
    },
    run: tracked<{ path: string }>(
      () => "Deleting",
      (i) => i.path,
      async ({ path }) => {
        const abs = at(path);
        const info = await stat(abs);
        let extra = "";
        if (info.isDirectory()) {
          const inside = await readdir(abs);
          extra = `folder containing ${inside.length} item(s)`;
        } else {
          extra = `${(info.size / 1024).toFixed(1)} KB`;
        }

        // Deletion is never routine — always high, always asked.
        const allowed = await ctx.confirm({
          action: info.isDirectory() ? "Delete folder and contents" : "Delete file",
          target: show(abs),
          detail: extra,
          danger: "high",
        });
        if (!allowed) return "The user declined that deletion.";

        await rm(abs, { recursive: true, force: false });
        return `Deleted ${show(abs)}.`;
      },
    ),
  };

  const createFolderTool: ToolSpec = {
    name: "create_folder",
    description: "Create a folder, including any missing parents.",
    parameters: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false,
    },
    run: tracked<{ path: string }>(
      () => "Creating folder",
      (i) => i.path,
      async ({ path }) => {
        const abs = at(path);
        await mkdir(abs, { recursive: true });
        return `Created ${show(abs)}.`;
      },
    ),
  };

  /* ---------------- the desktop itself ---------------- */

  const openPathTool: ToolSpec = {
    name: "open_path",
    description:
      `Open a file or folder — a folder opens in ${FILE_MANAGER}, a file opens in its default app. Use this when the user asks to see or open something.`,
    parameters: {
      type: "object",
      properties: {
        path: { type: "string" },
        reveal: {
          type: "boolean",
          description: `Show the item highlighted in ${FILE_MANAGER} instead of opening it.`,
        },
      },
      required: ["path"],
      additionalProperties: false,
    },
    run: tracked<{ path: string; reveal?: boolean }>(
      () => "Opening",
      (i) => i.path,
      async ({ path, reveal }) => {
        const abs = at(path);
        if (!existsSync(abs)) return `${show(abs)} doesn't exist.`;
        if (reveal) {
          shell.showItemInFolder(abs);
          return `Showing ${show(abs)} in ${FILE_MANAGER}.`;
        }
        const error = await shell.openPath(abs);
        return error ? `${OS_NAME} refused to open it: ${error}` : `Opened ${show(abs)}.`;
      },
    ),
  };

  const launchAppTool: ToolSpec = {
    name: "launch_app",
    description:
      `Start an application by name — e.g. ${IS_WINDOWS ? "notepad, calc, chrome, code, explorer" : "Safari, Terminal, Visual Studio Code"}, spotify. Asks the user first.`,
    parameters: {
      type: "object",
      properties: {
        app: { type: "string", description: "Executable or app name, without a path." },
        args: { type: "string", description: "Optional arguments, e.g. a file to open with it." },
      },
      required: ["app"],
      additionalProperties: false,
    },
    run: tracked<{ app: string; args?: string }>(
      () => "Launching app",
      (i) => i.app,
      async ({ app, args }) => {
        const name = app.trim();
        // A name, not a command line — anything with an operator belongs in
        // run_command, where the user sees the whole thing before approving.
        if (/[&|;<>`$\n\r]/.test(name)) {
          return "That looks like a command, not an app name. Use run_command instead.";
        }
        const allowed = await ctx.confirm({
          action: "Launch application",
          target: name,
          detail: args,
          danger: "low",
        });
        if (!allowed) return "The user declined that launch.";

        await run(launchCommand(name, args), {
          windowsHide: true,
          timeout: 15_000,
        });
        return `Launched ${name}.`;
      },
    ),
  };

  const runCommandTool: ToolSpec = {
    name: "run_command",
    description:
      `Run a ${SHELL_NAME} command and return its output. Always asks the user first, showing them the exact command. Use for things no other tool covers.`,
    parameters: {
      type: "object",
      properties: {
        command: { type: "string", description: "The exact command line." },
        cwd: { type: "string", description: "Folder to run it in." },
      },
      required: ["command"],
      additionalProperties: false,
    },
    run: tracked<{ command: string; cwd?: string }>(
      () => "Running command",
      (i) => i.command.slice(0, 80),
      async ({ command, cwd }) => {
        const where = cwd ? at(cwd) : ctx.workspaceRoot;

        // The user sees the verbatim command — an allowlist would be a false
        // comfort here, since a shell has infinite ways to say the same thing.
        const allowed = await ctx.confirm({
          action: "Run shell command",
          target: command,
          detail: `in ${show(where)}`,
          danger: "high",
        });
        if (!allowed) return "The user declined that command.";

        try {
          const { stdout, stderr } = await run(command, {
            cwd: where,
            timeout: COMMAND_TIMEOUT_MS,
            windowsHide: true,
            maxBuffer: 1024 * 1024,
          });
          const out = `${stdout}${stderr ? `\n[stderr]\n${stderr}` : ""}`.trim();
          return out || "Command finished with no output.";
        } catch (err) {
          const e = err as { stdout?: string; stderr?: string; message?: string; killed?: boolean };
          if (e.killed) return `Command timed out after ${COMMAND_TIMEOUT_MS / 1000}s.`;
          return `Command failed: ${e.stderr?.trim() || e.message}`;
        }
      },
    ),
  };

  /* ---------------- the machine ---------------- */

  const systemInfoTool: ToolSpec = {
    name: "system_info",
    description: "Report OS, CPU, memory, drives, and the current working folder.",
    parameters: { type: "object", properties: {}, required: [], additionalProperties: false },
    run: tracked<Record<string, never>>(
      () => "Checking system",
      () => "vitals",
      async () => {
        const gb = (n: number) => (n / 1024 ** 3).toFixed(1);
        let drives = "";
        const command = drivesCommand();
        if (command) {
          try {
            const { stdout } = await run(command, { timeout: 8000, windowsHide: true });
            drives = `\nDrives:\n${stdout.trim()}`;
          } catch {
            /* wmic is absent on newer Windows builds — not worth failing over */
          }
        }
        return [
          `Platform: ${platform()} ${release()}`,
          `CPU: ${cpus()[0]?.model ?? "unknown"} — ${cpus().length} cores`,
          `Memory: ${gb(totalmem() - freemem())} GB used of ${gb(totalmem())} GB`,
          `Home: ${homedir()}`,
          `Working folder: ${ctx.workspaceRoot}`,
          `Access: full machine — writes, deletes and commands ask before running`,
        ].join("\n") + drives;
      },
    ),
  };

  const READ = [readFileTool, searchFilesTool, globFilesTool, listDirectoryTool];
  const WRITE = [writeFileTool, editFileTool, createFolderTool, moveFileTool, deletePathTool];
  const DESKTOP = [openPathTool, launchAppTool];

  return {
    aria: [...READ, writeFileTool, openPathTool],
    kai: [...READ, ...WRITE, runCommandTool, openPathTool],
    vera: [...READ, ...WRITE, ...DESKTOP],
    orion: [systemInfoTool, ...READ, ...DESKTOP, runCommandTool, createFolderTool],
  } as const;
}

export type ToolSets = ReturnType<typeof buildTools>;
