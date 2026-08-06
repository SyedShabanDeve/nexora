# Releasing

How a build gets from this repo onto someone's machine.

---

## The short version

```sh
# 1. bump the version in both places
#      desktop/package.json   →  "version": "0.2.0"
#      src/lib/download.ts    →  RELEASE.version = "0.2.0"

# 2. tag it
git tag v0.2.0
git push origin v0.2.0
```

That's it. [`.github/workflows/release.yml`](.github/workflows/release.yml)
builds Windows on a Windows runner and macOS on a macOS runner, checksums
everything, and opens a **draft** release. Check the assets are all there, then
press publish — the download buttons on the site point at those exact URLs and
start working the moment you do.

To test the pipeline without publishing anything, run the workflow by hand from
the Actions tab and leave both inputs empty. It builds and uploads the
installers as workflow artifacts you can download and try.

**If a release fails part-way**, don't burn a version number on it. Fix the
cause, push to `main`, move the tag (`git tag -f v0.2.0 && git push -f origin
v0.2.0`), then run the workflow by hand with `tag: v0.2.0` and **publish**
ticked. Deleting and re-pushing a tag does not reliably re-fire the push
trigger, which is exactly why that input exists.

### If the publish job never gets a runner

This happened on 0.1.0: both builds succeeded, then the publish job sat in
GitHub's queue until it was cancelled. The installers are fine — they're
sitting in the run's artifacts. Finish it by hand:

```sh
gh run download <run-id> --dir ./out          # ~410 MB, takes a few minutes
cat ./out/**/SHA256SUMS-*.txt > ./out/SHA256SUMS.txt

gh release create v0.1.0 --draft \
  --title "Nexora 0.1.0" --notes-file notes.md \
  ./out/**/*.exe ./out/**/*.dmg ./out/SHA256SUMS.txt

gh release edit v0.1.0 --draft=false          # when you're happy with it
```

Note that **draft assets are not publicly downloadable** — the site's download
buttons stay dead until that last line runs. To pull a release back:
`gh release edit v0.1.0 --draft=true`.

---

## Why CI builds it and not your laptop

electron-builder cannot cross-compile these targets properly. An NSIS installer
with working shortcuts needs Windows; a `.dmg` needs macOS and its `hdiutil`.

That's also the only reason a macOS build exists at all — there is no Mac in
this project. The runner is the Mac.

---

## Code signing

There isn't any. A certificate is a paid, identity-verified purchase:

- **Windows** — an OV certificate is roughly $200–400/year, and SmartScreen
  reputation still takes weeks of downloads to build even with one. Without it,
  Windows shows *"Windows protected your PC"* and users must click **More info
  → Run anyway**.
- **macOS** — the Apple Developer Program is $99/year, and notarization needs
  that membership. Without it, Gatekeeper quarantines the download.

The macOS fix users need, documented on every release:

```sh
xattr -cr /Applications/Nexora.app
```

If you buy certificates later, electron-builder picks them up from these
environment variables — set them as repository secrets and add them to the
`Package` step in the release workflow:

| Platform | Secrets |
|---|---|
| Windows | `CSC_LINK` (base64 .pfx), `CSC_KEY_PASSWORD` |
| macOS | `CSC_LINK`, `CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` |

Then remove `CSC_IDENTITY_AUTO_DISCOVERY: false` and set `"identity"` back to
the certificate name in `desktop/package.json`.

---

## Building locally

```sh
cd desktop
npm run package        # Windows: NSIS installer + portable, into release/
npm run package:mac    # macOS only — needs an actual Mac
```

Installers land in `desktop/release/` and are gitignored. They are ~98 MB, over
GitHub's 100 MB per-file limit for git, and committing them would bloat the
repo permanently since git keeps every version forever. Release assets have no
such limit — that's what they're for.

### Keeping the installer small

electron-builder ships everything in `dependencies` into the app verbatim.
Only packages the **main process** requires at runtime belong there. Everything
the renderer uses — React, motion, icons — is bundled by Vite and must stay in
`devDependencies`, or it doubles the download for nothing. Getting this wrong
once took `app.asar` from 24.8 MB to 75.2 MB.

The remaining ~98 MB is Chromium. There is no way around it with Electron.

---

## The icon

`desktop/build/icon.ico` and `icon.png` are generated, not hand-drawn:

```sh
powershell -ExecutionPolicy Bypass -File desktop/build/make-icon.ps1
```

Windows takes the `.ico`; electron-builder converts the 1024px `.png` into the
macOS `.icns` during the build. Edit the geometry in the script rather than
replacing the binaries, so the two stay identical.

---

## The website

Pushing to `main` deploys it to GitHub Pages via
[`.github/workflows/pages.yml`](.github/workflows/pages.yml). One-time setup:
**Settings → Pages → Source: GitHub Actions**.

Other hosts work with no changes — the `SITE_BASE` env var only exists because
Pages serves from `/<repo>/` instead of the domain root. See
[DEPLOY.md](DEPLOY.md).

---

## About mobile

There is no mobile app and a standalone one wouldn't make sense.

Nexora's entire value is doing things on the computer in front of you: reading
your files, opening your apps, running your commands. On a phone there are no
files to read, no apps to drive, and no shell — the app would be a chat window
wrapped around an API anyone can already use in a browser.

The form that *would* make sense is a **remote control**: your phone talks to
the desktop app over your network, so you can queue work or ask where a file is
while you're away from the desk. That is a real project, not a wrapper — it
needs a listener in the main process, device pairing, an authenticated
transport, and a careful answer to "what happens when someone else on the
café Wi-Fi finds the port". It is weeks of work, and doing it badly would hand
an attacker the same full-machine access the desktop app has.

So it isn't built, and this is why, rather than a checkbox on a roadmap.
