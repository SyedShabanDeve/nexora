# Deploying the site

The marketing site is a static folder. Everything about shipping the *app* —
tagging, building installers, code signing — lives in
[RELEASING.md](RELEASING.md).

---

## Automatic (GitHub Pages)

Pushing to `main` deploys the site. One-time setup:

**Settings → Pages → Source: GitHub Actions**

That's the only step. [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
builds and publishes it, and the URL is
`https://<user>.github.io/<repo>/`.

Until Pages is switched on, the workflow builds fine and fails at the deploy
step. That is the expected error, not a broken config.

---

## Anywhere else

```sh
npm install
npm run build      # → dist/
```

`dist/` is a plain static folder — drop it on Netlify, Vercel, Cloudflare
Pages, or any web server. No environment variables, no build hooks, no server
runtime.

The one thing to know: **GitHub Pages serves from `/<repo>/`, everything else
serves from the root.** `vite.config.ts` reads `SITE_BASE` for that, and the
Pages workflow is the only thing that sets it. Every other host wants the
default, so change nothing.

### Custom domain

Add a `CNAME` file to `public/` containing the bare domain, point the DNS at
your host, and drop the `SITE_BASE` line from the Pages workflow — a custom
domain serves from the root like everyone else.

---

## Where the downloads come from

They are **not** shipped with the site. `src/lib/download.ts` builds GitHub
Release URLs from the version number:

```
https://github.com/SyedShabanDeve/nexora/releases/download/v0.1.0/Nexora-Setup-0.1.0.exe
```

Two reasons this beats putting the installer in `public/downloads/`:

| Host | Per-file limit | 98 MB installer? |
|---|---|---|
| GitHub Releases | 2 GB | ✅ what we use |
| Netlify / Vercel / Pages | 100 MB | ⚠️ barely — breaks on the next release |
| Cloudflare Pages | **25 MB** | ❌ the deploy itself fails |

And git keeps every version of every file forever, so committing a 98 MB
binary bloats the repo permanently — GitHub rejects files over 100 MB outright.

If a release hasn't been published yet, set `isReleased = false` in
`src/lib/download.ts`. The whole site switches to a "not out yet" state instead
of handing people a dead link.

---

## Checking a deploy

After the workflow goes green:

- the hero renders its 3D core (WebGL — check the console if it doesn't)
- the Download button opens the sheet, and the links point at
  `github.com/.../releases/download/...`
- Terms, Privacy and Licence open
- `⌘K` / `Ctrl-K` opens the command palette

CI also fails the build if `dist/` grows past 4 MB, which catches an
accidental dependency before it reaches anyone.
