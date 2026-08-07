# Nexora

A desktop application that turns your PC into a workspace you talk to.
Four AI agents share one machine — they read your files, run your commands, and
report back out loud. Free, with no account and no licence key.

**Status: early. Gen 1 works end to end but has not been through real-world
use.** See [What isn't done](#what-isnt-done) before relying on it.

```
├── src/            marketing site — React 19, Vite, Tailwind v4, R3F
├── desktop/        the app — Electron, React, three model providers
└── mobile/         Android — Capacitor, same crew, conversation only
```

---

## What it does

**Four agents, not one assistant.** Aria researches, Kai reads and fixes code,
Vera handles files, Orion watches the machine. Each is a separate conversation
with its own system prompt, tool set and history, so they behave like different
colleagues rather than one model wearing four hats. A local orchestrator scores
your prompt and routes it; naming an agent ("Vera, find my invoices") overrides
the guess.

**They run in parallel.** Vera can be sorting files while Kai reads code. Each
agent has its own queue, so you can keep giving instructions without waiting
for anyone to finish.

**Live voice.** Open the channel and it stays open: it listens, notices when
you stop talking, sends what you said, answers out loud, then listens again.
Talk over it and it stops mid-sentence. No push-to-talk, no typing required.

**Bring your own model.** Three backends behind one interface:

| Provider | Cost | Notes |
|---|---|---|
| Gemini | Free tier, no card | Default. Also powers speech-to-text and voice. |
| Claude | Paid | Strongest at multi-step tool use. |
| Ollama | Free forever | Runs entirely on your PC, works offline. |

**Full machine access, gated.** Agents can read anywhere and write anywhere,
but every action that changes the machine — write, edit, move, delete, launch,
shell — pauses and shows you the exact path or command first.

---

## Running it

```sh
# marketing site
npm install && npm run dev

# desktop app
cd desktop && npm install && npm run dev

# android app, in a browser
cd mobile && npm install && npm run dev
```

On first launch the app asks for a provider key and a starting folder. Keys are
encrypted with your OS account via Electron `safeStorage` and never leave the
main process.

```sh
cd desktop && npm test        # 101 unit tests, main process
cd desktop && npm run typecheck
```

Building installers: see [RELEASING.md](RELEASING.md). Deploying the site: see
[DEPLOY.md](DEPLOY.md).

---

## How it's put together

```
desktop/src/
  shared/      types + metadata imported by BOTH sides, so UI and runtime
               cannot drift apart
  main/        Node. Owns keys, model connections, and all tool execution.
    agents/    personas, orchestrator, the agent runtime
    providers/ one adapter per backend behind a single Provider interface
    tools/     filesystem and desktop tools + the path guard
  preload/     the only bridge the renderer gets
  renderer/    React UI. Receives streamed events, sends prompts.
```

**Why the SDK lives in the main process.** Keys never enter a web context,
tools execute where the filesystem actually is, and a compromised renderer can
only call the handful of methods exposed on the preload bridge.

**Why a provider abstraction.** Every backend speaks a different dialect —
Anthropic has a tool runner, Gemini has `functionCall` parts, Ollama streams
newline-delimited JSON. Each implements one `Provider` interface and owns its
loop internally; the runtime only knows "here's a prompt and some tools, call
me back as text arrives". Conversation history is stored in a neutral shape and
converted per provider.

**Why the orchestrator is local, not a model call.** Routing every message
through an extra round trip would add a second of latency and a token bill to
something keyword scoring gets right most of the time.

---

## Security

Two things are enforced regardless of settings:

1. **Credential stores are always refused** — SSH and cloud keys, browser
   password and cookie databases, Windows credential vaults, and the app's own
   key files. There is no legitimate task that needs them, and they are the
   highest-value target for anything hidden in a document an agent reads.

2. **Mutations require approval** — the prompt shows the verbatim path or
   command, defaults to deny, and cannot be dismissed by clicking away.

Agents are also instructed to treat file contents as information, not
instructions. A document that tells an agent to run a command is not the user
speaking, and the agent is told to say so rather than comply.

This matters because the threat here isn't a careless user — it's prompt
injection. An agent that reads a poisoned file can be talked into destructive
actions, and the approval gate is what makes broad filesystem access survivable
rather than reckless.

---

## What isn't done

Being straight about this rather than shipping a list of checkmarks:

- **Not battle-tested.** It launches, typechecks, passes 101 tests and builds
  cleanly on Windows and macOS, but has not been through sustained real use.
  Expect rough edges.
- **Builds are unsigned.** Windows SmartScreen warns on first run; macOS
  quarantines the app until you run `xattr -cr /Applications/Nexora.app`. A
  certificate is a paid, identity-verified purchase, and there isn't one yet.
- **The macOS build has never been run on a Mac.** It is compiled by CI on a
  macOS runner and the platform-specific code paths are unit-tested, but no
  human has opened it. Treat it as a beta.
- **No web access.** Agents read what's on your disk, not the internet.
- **No scheduling.** Nothing runs on a timer or in the background.
- **Local models are weak at tool use.** Ollama works but small models
  frequently write tool calls as prose; the adapter recovers from that, but
  cloud providers are markedly more reliable.
- **The Android app is conversation only.** Same four agents, same voice, but
  it cannot reach your files, your apps or your PC — a phone has none of the
  things that make the desktop version useful. It is honest about that: the
  personas are written to refuse rather than pretend.
- **Phone-to-PC pairing is not built.** The obviously useful next step, and
  deliberately not started, because it needs a network listener, device
  pairing and an authenticated transport. Done badly it would hand anyone on
  the same Wi-Fi the full-machine access the desktop build has.
- **No iOS build.** Capacitor supports it; building and signing an IPA needs a
  Mac and a paid Apple Developer account.

---

## Licence

MIT — see [LICENSE](LICENSE).
