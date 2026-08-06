# Nexora Desktop — Gen 1

A living AI workspace for Windows. Four resident agents share one Claude
connection, each with its own persona, tool set, and conversation thread.

## Run it

```sh
npm install
npm run dev
```

On first launch you pick an engine, supply its credential, and choose the folder
the agents may read. Keys are encrypted with your Windows account via Electron
`safeStorage` and never leave the main process.

### Engines

| Engine | Cost | Card needed | Get a key |
|---|---|---|---|
| **Gemini** | Free tier | No | [aistudio.google.com/api-keys](https://aistudio.google.com/api-keys) |
| **Claude** | Paid, from $5 | Yes | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| **Ollama** | Free forever, offline | No | [ollama.com/download](https://ollama.com/download) |

Gemini is the default because it costs nothing and needs no payment method —
which matters in markets where international cards are hard to get. Claude is
meaningfully better at multi-step tool use; switch to it when a task is hard.

Ollama runs the model on this PC. Install it, then pull a model:

```sh
ollama pull qwen2.5:7b     # ~4.5 GB, needs ~6 GB free RAM
ollama pull qwen2.5:3b     # ~2 GB, faster on older machines
```

Without a supported GPU everything runs on the CPU, so expect a few tokens per
second and multi-minute agent turns. Small local models are also noticeably
worse at chaining tool calls — fine for testing the app, frustrating for real
work. Each provider keeps its own model choice, so switching back and forth
never loses your settings.

### If `npm run dev` crashes with `Cannot read properties of undefined (reading 'requestSingleInstanceLock')`

Your shell has `ELECTRON_RUN_AS_NODE=1` set, which makes `electron.exe` behave
as plain Node — `require("electron")` then returns a path string instead of the
API. Clear it first:

```powershell
Remove-Item Env:ELECTRON_RUN_AS_NODE
npm run dev
```

### If install leaves `node_modules/electron` without a binary

Electron downloads its runtime from GitHub in a postinstall step. If that was
blocked, run it manually:

```sh
cd node_modules/electron && node install.js
```

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Dev server with HMR for the renderer, live rebuild for main/preload |
| `npm run typecheck` | Typechecks main+preload and renderer separately |
| `npm run build` | Typecheck, then bundle all three targets into `out/` |
| `npm run package` | Build, then produce a Windows installer via electron-builder |

## Architecture

```
src/
  shared/      types, agent metadata, provider metadata — imported by BOTH
               sides, so the UI and the runtime can never drift apart
  main/        Node. Owns the keys, the model connections, and all tool execution.
    agents/    personas (system prompts), orchestrator (routing), runtime (the loop)
    providers/ one adapter per backend behind a single Provider interface
    tools/     read-only local tools + the path guard that confines them
  preload/     the only bridge the renderer gets — no ipcRenderer, no node, no key
  renderer/    React UI. Receives streamed events, sends prompts. Nothing else.
```

**Why the SDK lives in main, not the renderer.** Keys never enter a web context,
tools execute where the file system actually is, and a compromised renderer can
only call the handful of methods exposed on the preload bridge.

**Why a local orchestrator instead of server-side multi-agent.** Hosted
multi-agent products run the loop on the vendor's infrastructure with a vendor
sandbox — but Nexora's tools must run on the user's own machine. So the loop is
ours: `orchestrator.ts` scores the prompt against each persona's cues and picks
a resident. An explicit name ("Vera, find my invoices") always wins.

**Why a provider abstraction.** Every backend speaks a different dialect —
Anthropic has a tool runner and thinking blocks, Gemini has `functionCall`
parts, Ollama streams newline-delimited JSON. Rather than let those differences
leak upward, each implements `Provider` from `providers/types.ts` and owns its
own agent loop internally. The runtime only knows: here's a system prompt, a
history, some tools — call me back as text arrives.

Adding a fourth backend means one new file and one entry in two tables. The
conversation history is stored in a neutral `Turn[]` shape and converted per
provider, which is also why switching provider clears the threads: a history
containing one backend's tool calls can't be replayed into another's.

## The crew

| Agent | Role | Tools |
|---|---|---|
| Aria | Research | read, search, glob, list |
| Kai | Engineering | read, search, glob, list |
| Vera | Files & Memory | list, glob, read, search |
| Orion | Operations | system info, list, read |

Each holds its own message history, so they remember their own threads
independently.

## Security posture (Gen 1)

Everything the model asks for is untrusted input. Two gates run on every path
before any read:

1. **Workspace containment** — the resolved *real* path (symlinks followed)
   must sit inside the configured workspace root.
2. **Sensitive-name denylist** — `.ssh`, `.aws`, `.env`, browser profile
   stores, and similar are refused even when they are inside the workspace.

This release is **read-only**: no writes, no deletes, no shell, no network from
tools. Write and shell access are the next milestone and land behind a
per-action approval gate — do not ship them without one, because a poisoned
document is enough to turn an agent into a destructive command.

## Models

Defaults: `gemini-2.5-flash`, `claude-opus-5`, `qwen2.5:7b`. Every picker also
accepts a typed model id, so a stale suggestion in `shared/providers.ts` can
never block you from using a newly released model.

On Claude, adaptive thinking runs with `display: "summarized"` so the reasoning
is available to show in the UI, and `effort` is adjustable from the engine
panel. The other backends don't expose an equivalent knob, so that control is
hidden when they're selected.

Usage is billed to your own provider account — Nexora never proxies traffic and
takes no cut.
