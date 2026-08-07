# Nexora Mobile — Android

The same four residents as the desktop app, in your pocket. Conversation and
voice, in English or Urdu, with your own model key.

**Read this first: the phone build cannot touch your PC.** No files, no apps,
no shell, no internet browsing, no reminders. It is a conversation, and it says
so — the personas are written to refuse rather than pretend. Everything about
controlling a machine lives in the desktop build.

## Run it

```sh
npm install
npm run dev          # in a browser, on http://localhost:5176
```

The browser is fine for the UI and the chat. Voice needs a microphone
permission the browser will ask for; storage falls back to the web
implementation of Capacitor Preferences, so nothing persists between hard
reloads the way it does on device.

## Build an APK

You need the Android SDK and a JDK — neither of which is on the machine this
was written on, which is why CI builds it:

```sh
npm run sync         # build the web layer, copy it into android/
cd android && ./gradlew assembleRelease
```

Or push a tag and let `.github/workflows/release.yml` do it on a runner that
already has the toolchain. See [RELEASING.md](../RELEASING.md).

## How it's put together

```
src/
  lib/
    personas.ts   the four residents, written for a phone
    router.ts     which one answers — a keyword score, not a model call
    providers.ts  Gemini, Claude and LAN Ollama over plain fetch
    voice.ts      speech in and out, both through Gemini
    audio.ts      WAV encoding, because the speech APIs reject WebM
    storage.ts    keys, settings and conversation, on the device
  hooks/
    useCrew.ts    send → stream → persist, the whole flow in one file
    useVoice.ts   the hands-free loop
  components/     setup, chat, orb, settings
android/          the Capacitor shell, committed so CI can build it
```

**Why no vendor SDKs.** They are written for Node, pull in polyfills a WebView
does not need, and would roughly triple the app's JavaScript for what amounts
to three `fetch` calls. The wire formats are small enough to write out.

**Why the agent metadata is imported from `../desktop/src/shared`.** Vera
should be the same person on both. The names, roles and colours are one
definition; only the system prompts differ, because the desktop ones describe
tools that do not exist here.

**Why speech goes through Gemini rather than the phone's own.** Android's TTS
only speaks languages the user has installed, so a phone without an Urdu pack
reads Urdu with an English accent — the exact complaint that put cloud speech
in the desktop app. Gemini is natively multilingual and the key the user
already has for chat covers both directions.

**Why the key sits in Preferences.** There is no `safeStorage` and no OS
keychain available here, so it is protected by Android's app sandbox rather
than by encryption. That is the honest limit of a bring-your-own-key mobile
app, and the setup screen says so rather than implying more. Calls go straight
from the device to Google or Anthropic — there is no server in between, and we
never see the key, the prompt or the reply.

## Tests

```sh
npm test
```

Covers routing, the WAV encoder (a wrong byte there is silent transcription
failure, not a crash) and the markdown stripping that stops the voice reading
asterisks aloud.

## What isn't done

- **Pairing with the desktop app.** The obviously useful next step — queue work
  for your PC from your phone — and deliberately not started, because it needs
  a network listener, device pairing and an authenticated transport. Doing it
  badly would hand anyone on the same Wi-Fi the full-machine access the desktop
  build has.
- **iOS.** Capacitor supports it, but building and signing an IPA needs a Mac
  and a paid Apple Developer account.
- **Play Store.** The APK is a direct download. Listing it needs a one-off
  developer registration and a review cycle.
- **Attachments.** You can paste text, but not hand it a photo or a PDF yet.
