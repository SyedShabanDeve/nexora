/**
 * Single source of truth for marketing copy + product data.
 * Sections import from here so wording changes never require touching layout.
 */

export const BRAND = {
  name: "Nexora",
  wordmark: "NEXORA",
  tagline: "Your PC, awakened.",
  email: "hello@nexora.ai",
  location: "Multan Road, Vehari, Punjab, Pakistan",
  /** International format, no + or spaces, e.g. "923001234567". Empty hides the link. */
  whatsapp: "",
  year: new Date().getFullYear(),
};

/* ------------------------------------------------------------------ */
/* Agents — the resident crew                                          */
/* ------------------------------------------------------------------ */

export type Agent = {
  id: string;
  name: string;
  role: string;
  spec: string;
  hue: string; // hex used for glow + accent
  desk: { x: number; y: number }; // % coords inside the town floor
  status: string;
};

export const AGENTS: Agent[] = [
  {
    id: "aria",
    name: "Aria",
    role: "Research",
    spec: "Reads the web, compares sources, and hands back a decision — not ten tabs.",
    hue: "#45d9f8",
    desk: { x: 24, y: 30 },
    status: "Comparing 6 vendor docs",
  },
  {
    id: "kai",
    name: "Kai",
    role: "Engineering",
    spec: "Writes, runs and fixes code on your machine. Ships the script, then proves it works.",
    hue: "#9c8dff",
    desk: { x: 68, y: 26 },
    status: "Running build · 41s",
  },
  {
    id: "vera",
    name: "Vera",
    role: "Files & Memory",
    spec: "Knows where everything is. Renames, sorts, and remembers what you told her last month.",
    hue: "#5df2c0",
    desk: { x: 26, y: 70 },
    status: "Sorting 1,204 files",
  },
  {
    id: "orion",
    name: "Orion",
    role: "Operations",
    spec: "Drives the desktop itself — apps, windows, settings, schedules. The hands of the system.",
    hue: "#ffc46b",
    desk: { x: 70, y: 68 },
    status: "Opening Photoshop",
  },
];

/* ------------------------------------------------------------------ */
/* Feature bento                                                       */
/* ------------------------------------------------------------------ */

export const FEATURES = [
  {
    title: "Talk, don't type",
    body: "Natural voice with real interruption handling. Cut it off mid-sentence like you would a person — it stops, listens, adjusts.",
    icon: "waveform",
    span: "lg:col-span-2",
  },
  {
    title: "Bring your own key",
    body: "Point it at your own provider. No per-seat markup, no metered middleman, no surprise bill.",
    icon: "key",
    span: "",
  },
  {
    title: "Runs on your metal",
    body: "Files, memory and history stay on your disk. The model call leaves — your data doesn't.",
    icon: "shield",
    span: "",
  },
  {
    title: "Hands on the desktop",
    body: "Opens apps, moves windows, renames folders, fills forms, exports reports. Real actions, not chat about actions.",
    icon: "cursor",
    span: "lg:col-span-2",
  },
  {
    title: "Memory that persists",
    body: "It remembers your projects, preferences and people across sessions — and you can read, edit or wipe that memory anytime.",
    icon: "brain",
    span: "lg:col-span-2",
  },
  {
    title: "Urdu, Hindi & English",
    body: "Speaks and understands all three, mid-sentence code-switching included. Bolo jaise aap bolte ho.",
    icon: "globe",
    span: "",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Live task feed                                                      */
/* ------------------------------------------------------------------ */

export const TASK_FEED = [
  { agent: "Aria", hue: "#45d9f8", text: "Pulled Q3 pricing from 4 competitor sites", state: "done", time: "0:12" },
  { agent: "Vera", hue: "#5df2c0", text: "Renamed 312 invoices → YYYY-MM-vendor.pdf", state: "done", time: "0:31" },
  { agent: "Kai", hue: "#9c8dff", text: "Patched the export script, tests passing", state: "run", time: "1:04" },
  { agent: "Orion", hue: "#ffc46b", text: "Scheduled the backup for 2:00 AM nightly", state: "run", time: "1:19" },
  { agent: "Aria", hue: "#45d9f8", text: "Drafting the summary for your 4 PM call", state: "queue", time: "—" },
  { agent: "Vera", hue: "#5df2c0", text: "Archiving last year's project folder", state: "queue", time: "—" },
] as const;

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */

/**
 * PLACEHOLDER — these are written copy, not real people.
 *
 * The section is not rendered anywhere for exactly that reason: publishing
 * invented quotes attributed to named individuals is a lie, however good the
 * layout looks. Replace every entry with a real, permitted quote from a real
 * user before wiring <Testimonials /> back into App.tsx.
 */
export const TESTIMONIALS = [
  { name: "Ahmed R.", city: "Karachi", role: "Founder", quote: "Pehli baar laga PC mujhse baat kar raha hai. The voice is the part that gets everyone — my whole team asked for it." },
  { name: "Saad M.", city: "Islamabad", role: "Product Designer", quote: "My desk feels like a cockpit now. It isn't a productivity tool, it's a shift in how I use a machine." },
  { name: "Zain A.", city: "Lahore", role: "Engineer", quote: "It reads intent, not commands. Closest thing I've used to a real partner instead of a search box." },
  { name: "Hamza T.", city: "Faisalabad", role: "Content Creator", quote: "I've tried every 'AI assistant' out there. This is the only one that feels like it belongs in 2070." },
  { name: "Daniyal K.", city: "Rawalpindi", role: "Designer", quote: "I didn't want another utility, I wanted a vibe. Room lights off, Nexora on — the immersion is unreal." },
  { name: "Zohaib A.", city: "Multan", role: "Streamer", quote: "Turned it on during a stream and chat lost it. 'Is that JARVIS?!' The flex is real and the features back it up." },
  { name: "Usama T.", city: "Peshawar", role: "Developer", quote: "Reviewed four other tools this month. They showed me features. Nexora showed me a future." },
  { name: "Bilal S.", city: "Sialkot", role: "Agency Owner", quote: "Four agents working while I'm in a meeting. I come back to finished work, not a to-do list." },
] as const;

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

/**
 * Nexora itself is free. The only cost a user can incur is whatever their own
 * AI provider charges — and two of the three supported providers cost nothing,
 * so "free" is the honest headline rather than a teaser.
 */
export const OFFER = {
  badge: "Desktop App · Gen 1",
  headline: "Free. No licence, no seat count, no catch.",
  note: "Download it, connect a provider, and it's yours. Nothing to buy from us — ever.",
  includes: [
    "Free forever — no licence fee, no subscription",
    "Install on as many PCs as you like",
    "Bring your own AI provider, or run entirely offline",
    "Gemini's free tier and local Ollama both cost nothing",
    "Every Gen 1 update included",
    "Files and history stay on your machine",
    "Windows 10 & 11",
  ],
  bestFor: ["Solo builders", "Sci-fi lovers", "Power users"],
  cta: "Download free",
};

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */

export const FAQ = [
  {
    q: "What exactly is Nexora?",
    a: "A desktop application for Windows that replaces the flat, silent computer experience with a living one. You get a voice assistant that holds real conversation, a visual system core that shows what the AI is thinking, and four resident agents that carry out multi-step work on your actual machine.",
  },
  {
    q: "What can it actually do on my PC?",
    a: "Open and control apps, organise and rename files in bulk, read documents and answer questions about them, write and run scripts, research the web and hand back a summary, schedule recurring jobs, and hold everything in a memory it carries between sessions. You watch it happen on screen — nothing is a black box.",
  },
  {
    q: "What does it cost?",
    a: "Nexora is free. There is no licence to buy, no subscription, no activation key and no seat limit — download it and use it on as many machines as you want. The only money involved is whatever your own AI provider charges you, and two of the three we support cost nothing.",
  },
  {
    q: "Then how do I run it for free?",
    a: "Two ways. Google's Gemini gives you a free API key with no card required — that's the default and it's plenty for everyday use. Or install Ollama and run a model entirely on your own PC, which costs nothing and works with no internet at all. Claude is the third option: markedly better at multi-step work, but it needs a paid account.",
  },
  {
    q: "Do I need my own AI provider key?",
    a: "For the cloud options, yes — and that's deliberate. You connect your own account, so you control the model, the spend and the data path. We never sit between you and the model and never mark up your usage. With Ollama you need no key at all. Setup is a guided one-screen step on first launch.",
  },
  {
    q: "What's the catch?",
    a: "There isn't one hiding in the pricing, but there is one worth knowing: this first release is read-only. Nexora can read the folder you point it at, and nothing else — it cannot edit, delete, move or run anything yet. Write access and desktop automation come next, behind a per-action approval prompt.",
  },
  {
    q: "What are the system requirements?",
    a: "Windows 10 (build 19045+) or Windows 11, a 64-bit CPU, 8 GB RAM minimum with 16 GB recommended, 4 GB free disk space, and a stable internet connection for model calls. A dedicated GPU is optional and only improves interface smoothness, not capability. macOS is in development.",
  },
  {
    q: "What support is there?",
    a: "Email and WhatsApp go straight to the team, and there's a written setup guide. Most questions get an answer the same day. Since nobody is paying us, that's a promise about effort rather than a service level — but it's one we've kept so far.",
  },
] as const;
