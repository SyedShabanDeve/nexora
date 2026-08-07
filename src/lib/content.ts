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
    spec: "Reads your documents, compares them, and hands back an answer — not ten open tabs.",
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
    spec: "Drives the desktop itself — opens apps and folders, runs commands, reports on the machine.",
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
    body: "Opens apps and folders, writes and edits files, renames in bulk, runs commands. Real actions, not chat about actions — and each one asks you first.",
    icon: "cursor",
    span: "lg:col-span-2",
  },
  {
    title: "Memory that persists",
    body: "Close the app and reopen it — the conversation is still there. Every agent picks up where it left off, and one button wipes the lot.",
    icon: "brain",
    span: "lg:col-span-2",
  },
  {
    title: "Urdu & English",
    body: "Pick your language and a male or female voice. The Urdu sounds Urdu, not English with an accent. Bolo jaise aap bolte ho.",
    icon: "globe",
    span: "",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Live task feed                                                      */
/* ------------------------------------------------------------------ */

export const TASK_FEED = [
  { agent: "Aria", hue: "#45d9f8", text: "Read 4 vendor PDFs, pulled out the pricing", state: "done", time: "0:12" },
  { agent: "Vera", hue: "#5df2c0", text: "Renamed 312 invoices → YYYY-MM-vendor.pdf", state: "done", time: "0:31" },
  { agent: "Kai", hue: "#9c8dff", text: "Patched the export script, tests passing", state: "run", time: "1:04" },
  { agent: "Orion", hue: "#ffc46b", text: "Copied the project folder to the backup drive", state: "run", time: "1:19" },
  { agent: "Aria", hue: "#45d9f8", text: "Drafting a summary of the meeting notes", state: "queue", time: "—" },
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
    "Windows 10 & 11 · macOS 12+ · Android",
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
    a: "A desktop application for Windows and macOS that replaces the flat, silent computer experience with a living one. You get a voice assistant that holds real conversation, a visual system core that shows what the AI is thinking, and four resident agents that carry out multi-step work on your actual machine. There is an Android build too, though it is conversation and voice only — see below."
  },
  {
    q: "What can it actually do on my PC?",
    a: "Read any file or folder on the machine, search across them, write and edit files, rename and move things in bulk, create and delete folders, open apps and documents, and run shell commands. It remembers all of it between sessions. Everything that changes your machine shows you exactly what it wants to do and waits for you to say yes. You watch it happen on screen — nothing is a black box.",
  },
  {
    q: "Is there a phone app?",
    a: "Yes, for Android, and it is free like everything else. Be clear about what it is though: the same four agents, the same voice in English or Urdu, but conversation only. It cannot reach your files, your apps, or your PC — a phone has none of the things that make the desktop version useful. Use it to think out loud, get something explained, or have Vera remember what you told her. Controlling your computer from your phone is a separate piece of work and is not built yet.",
  },
  {
    q: "What can't it do yet?",
    a: "It has no web access — it reads what's on your disk, not what's on the internet. It can't schedule jobs to run later, control other windows, or click around inside apps. The Android build can't reach your PC. And nothing is code-signed yet, so Windows and macOS both warn you the first time you run it. Those are the honest gaps; everything else on this page it does today.",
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
    q: "Is it safe to give it my whole machine?",
    a: "Reading is free — it can look anywhere except credential stores like your SSH keys, browser passwords and system hives, which are refused outright and can't be unlocked. Anything that changes the machine — writing, deleting, moving, launching, running a command — stops and shows you the exact path or command before it happens. Nothing runs unless you press allow. That gate exists because everything an agent reads is untrusted input: a document can try to talk it into something you didn't ask for.",
  },
  {
    q: "What's the catch?",
    a: "It isn't hiding in the pricing. The real ones: the builds aren't code-signed, so Windows SmartScreen and macOS Gatekeeper both complain the first time. There's no web access. And if you run it on a small local model through Ollama, it will sometimes get confused on multi-step work — that's the model, not the app, and a cloud provider fixes it instantly.",
  },
  {
    q: "What are the system requirements?",
    a: "For the desktop app: Windows 10 (build 19045+), Windows 11, or macOS 12+, a 64-bit CPU, 8 GB RAM minimum with 16 GB recommended, and 500 MB of disk space. The Android build needs Android 6 or newer and about 8 MB. An internet connection is needed for cloud providers — Ollama needs none.",
  },
  {
    q: "What support is there?",
    a: "Email, and the source on GitHub — issues and pull requests welcome. This is a free project built by one person, so treat that as a promise about effort rather than a service level.",
  },
] as const;
