/**
 * Legal + policy copy, rendered in a modal so the site stays a single page
 * with no router. Replace the placeholder specifics (company entity,
 * jurisdiction) before going live.
 *
 * Nexora is distributed free of charge, so there is no refund policy and no
 * activation scheme — the documents below say so plainly rather than leaving
 * commercial language lying around that no longer applies.
 */

export type LegalDoc = {
  id: LegalId;
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
};

export type LegalId = "terms" | "privacy" | "licence";

const UPDATED = "5 August 2026";

export const LEGAL: Record<LegalId, LegalDoc> = {
  terms: {
    id: "terms",
    title: "Terms of Use",
    updated: UPDATED,
    sections: [
      {
        heading: "Nexora is free",
        body: "You may download, install and use Nexora at no cost, on as many computers as you like, for personal or commercial work. There is no licence to buy, no subscription, no activation key and no seat limit. We do not charge you anything, now or later, for the version you have.",
      },
      {
        heading: "Your AI provider account is separate",
        body: "Nexora connects to an AI provider you choose. Google Gemini's free tier and a local Ollama install both cost nothing; Anthropic's Claude is a paid service. Any charges from that provider are between you and them, billed directly to you. We never resell, meter, proxy or mark up your usage, and we are not a party to your agreement with them.",
      },
      {
        heading: "What the agents can do",
        body: "Nexora can read files anywhere on your computer, except credential stores — SSH keys, browser password databases, system hives and similar — which it refuses and which you cannot override. Anything that changes your machine, including writing, editing, moving, deleting, opening applications and running shell commands, requires your explicit approval each time, showing you the exact path or command first. You are responsible for what you approve, for the instructions you give it, and for keeping backups of anything you cannot afford to lose.",
      },
      {
        heading: "Acceptable use",
        body: "Don't use Nexora to break the law, to access systems you aren't authorised to access, or to generate content that harms others. Don't redistribute modified builds as though they were official releases.",
      },
      {
        heading: "No warranty",
        body: "Nexora is provided as-is, with no warranty of any kind. Because it is supplied free of charge, to the maximum extent permitted by law we accept no liability for data loss, lost profits, or any other damages arising from its use. If that is not an acceptable risk for your work, please don't use it.",
      },
      {
        heading: "Changes",
        body: "We may update these terms for future releases. Changes never apply retroactively to a copy you have already installed.",
      },
    ],
  },

  privacy: {
    id: "privacy",
    title: "Privacy Policy",
    updated: UPDATED,
    sections: [
      {
        heading: "The short version",
        body: "Your files, your conversation history, and your provider API key stay on your computer. We never receive them. Because Nexora is free and has no accounts, we hold no personal data about you at all unless you email us.",
      },
      {
        heading: "What stays on your machine",
        body: "Conversation history, agent memory, indexed file metadata, voice recordings and your provider key are all stored locally in your Windows user profile. The key is encrypted with your Windows account. You can inspect, export or delete any of it from inside the app, or by deleting the app's data folder.",
      },
      {
        heading: "What we collect",
        body: "Nothing. There is no sign-up, no licence server, no analytics inside the application and no telemetry beacon. If you email us for support, we hold that email until the thread is resolved.",
      },
      {
        heading: "What your AI provider sees",
        body: "When you ask Nexora something, the relevant prompt and context go directly from your machine to whichever provider you connected. Their privacy policy governs that exchange. We are not in the middle of it and cannot see it. Choose Ollama if you want nothing to leave the machine at all.",
      },
      {
        heading: "Voice input",
        body: "If you use the microphone, the recording is converted to audio in memory and sent to your configured provider for transcription, then discarded. It is never written to disk and never sent to us.",
      },
    ],
  },

  licence: {
    id: "licence",
    title: "Licence",
    updated: UPDATED,
    sections: [
      {
        heading: "No key, no limit",
        body: "There is nothing to activate. Download the installer, run it, and Nexora works. Install it on your desktop, your laptop and your work machine — we don't count, because there is nothing to count.",
      },
      {
        heading: "You may share the installer",
        body: "Pass the download link to anyone. Please link to the official site rather than re-hosting the file yourself, so people always get the current build and can see it hasn't been tampered with.",
      },
      {
        heading: "Updates",
        body: "Updates are free and always will be for this generation. Download the newer installer and run it over the top; your settings and history are preserved.",
      },
      {
        heading: "If it stops being free",
        body: "It won't for what you have. Any future paid edition would be a separate product with its own name and download — the build you installed stays free and keeps working.",
      },
    ],
  },
};

/* ------------------------------------------------------------------ */

const EVENT = "nexora:legal";

export function openLegal(id: LegalId) {
  window.dispatchEvent(new CustomEvent<LegalId>(EVENT, { detail: id }));
}

export function onLegalRequest(handler: (id: LegalId) => void) {
  const wrapped = (e: Event) => handler((e as CustomEvent<LegalId>).detail);
  window.addEventListener(EVENT, wrapped);
  return () => window.removeEventListener(EVENT, wrapped);
}
