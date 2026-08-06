# Deploying Nexora

Two artefacts ship: the marketing site (this folder) and the Windows installer
(`desktop/`). The site is free to host anywhere; the installer is the part that
needs a decision.

## The site

```sh
npm install
npm run build      # → dist/
```

`dist/` is a static folder. Drop it on Netlify, Vercel, Cloudflare Pages,
GitHub Pages, or any web server.

## The installer

```sh
cd desktop
npm install
npm run package    # → desktop/release/Nexora-Setup-<version>.exe
```

The current build is **98 MB**. Almost all of that is the Electron runtime —
our own code is 25 MB inside `app.asar` — so there is no meaningful trimming
left short of moving off Electron.

### It is already wired up

The installer is committed at `public/downloads/Nexora-Setup-0.1.0.exe`, and
`src/lib/download.ts` points at it. Build the site and the download button
works with no further setup.

### …but check your host's file-size cap first

| Host | Per-file limit | Works with a 98 MB installer? |
|---|---|---|
| GitHub Releases | 2 GB | ✅ recommended |
| Netlify | 100 MB | ⚠️ barely — will break on the next release |
| Vercel | 100 MB | ⚠️ same |
| GitHub Pages | 100 MB per file, 1 GB repo | ⚠️ same |
| Cloudflare Pages | **25 MB** | ❌ deploy will fail |

**If your host rejects it — or as soon as the file grows — move to GitHub
Releases.** It is free, unmetered, purpose-built for this, and keeps a 98 MB
binary out of your repo:

1. Create a release tagged `v0.1.0` on your repo
2. Attach `desktop/release/Nexora-Setup-0.1.0.exe`
3. Change one line in [`src/lib/download.ts`](src/lib/download.ts):

```ts
url: "https://github.com/<you>/<repo>/releases/download/v0.1.0/Nexora-Setup-0.1.0.exe",
```

4. Delete `public/downloads/` so the binary stops shipping with the site

## Shipping a new version

1. Bump `version` in `desktop/package.json`
2. `cd desktop && npm run package`
3. Upload the new `.exe` (or copy it into `public/downloads/`)
4. Update `RELEASE` in `src/lib/download.ts` — `version`, `fileName`,
   `sizeLabel`, `releasedOn`, `url`, and the checksum:

```powershell
(Get-FileHash .\desktop\release\Nexora-Setup-0.1.0.exe -Algorithm SHA256).Hash.ToLower()
```

The site publishes that hash on the download sheet so users can verify the file
hasn't been tampered with. Keep it accurate — a stale checksum is worse than
none, because it teaches people to ignore the check.

## Code signing

The installer is **unsigned**, so Windows SmartScreen shows a blue "unrecognised
app" warning on first run. Users must click *More info → Run anyway*. The
download sheet warns them about this, so it isn't a surprise — but it does cost
you installs.

Fixing it needs an Authenticode certificate (roughly $200–400/year from Sectigo,
DigiCert and similar). An OV certificate stops the warning after enough installs
build reputation; an EV certificate stops it immediately. Worth it once real
users are downloading; not worth it for a first release.
