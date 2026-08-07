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

## Android

`mobile/` is a Capacitor app: the same React stack, wrapped in a WebView, built
into an APK by the `Android` job in the release workflow. That job exists for
the same reason the macOS one does — there is no Android SDK or JDK on the
machine this is developed on, and the ubuntu runner has both.

### Signing

Android refuses to install an unsigned APK, so `mobile/android/app/build.gradle`
signs the release variant with a real keystore when one is configured and falls
back to the **debug key** when one isn't. The fallback is what makes a fork's
build installable at all, but it has a real cost: a debug key is regenerated per
machine, so an APK signed with one cannot be upgraded in place by an APK signed
with another. Users have to uninstall first, losing their conversation.

To fix that properly, create a keystore once and store it as repository
secrets:

```sh
keytool -genkeypair -v -keystore nexora.jks -keyalg RSA -keysize 4096 \
  -validity 10000 -alias nexora

base64 -w0 nexora.jks > nexora.jks.b64

gh secret set ANDROID_KEYSTORE_BASE64 < nexora.jks.b64
gh secret set ANDROID_KEYSTORE_PASSWORD
gh secret set ANDROID_KEY_ALIAS
gh secret set ANDROID_KEY_PASSWORD
```

Then **back the keystore up somewhere you will still have in five years, and
delete the base64 file.** Losing it means never being able to ship an update
that upgrades an existing install — there is no recovery, not even for you.
Never commit it; `.gitignore` refuses `*.jks` and `*.keystore` as a safety net.

### Icons

Generated, like the desktop ones:

```sh
powershell -ExecutionPolicy Bypass -File mobile/make-android-icons.ps1
```

Writes every mipmap density, the adaptive-icon foreground, and the splash
screens from the same geometry as the web favicon. Edit the script, not the
PNGs.

### What the phone build is, and isn't

It is the same four residents, the same routing, the same Urdu/English voice.
It is **not** a way to control your PC: no files, no apps, no shell, no
internet. The personas say so directly rather than offering and failing, and
so does the download sheet, because a download that does a third of what you
expected is worse than one you skipped.

The form that would close that gap is **pairing**: the phone talks to the
desktop app over your own network, so you can queue work while away from the
desk. That is a real project rather than a wrapper — a listener in the main
process, device pairing, an authenticated transport, and a careful answer to
"what happens when someone else on the café Wi-Fi finds the port". Done badly
it hands an attacker the same full-machine access the desktop build has, which
is why it is not started rather than half-started.

### iOS

Capacitor supports it and the web layer would work unchanged, but building and
signing an IPA needs a Mac and a paid Apple Developer account. The macOS
trick — borrow a CI runner — does not extend here, because distribution
outside TestFlight needs the paid membership regardless of where it compiles.
