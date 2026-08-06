import type { AgentId, AgentMeta } from "./types";

/**
 * Display metadata for the crew. Lives in shared/ because the renderer needs
 * it to draw the town and the main process needs it to build the personas —
 * one definition, no drift between the two.
 */
export const AGENTS: Record<AgentId, AgentMeta> = {
  aria: {
    id: "aria",
    name: "Aria",
    role: "Research",
    blurb: "Reads, compares, and hands back a decision — not ten open tabs.",
    hue: "#45d9f8",
    desk: { x: 23, y: 32 },
  },
  kai: {
    id: "kai",
    name: "Kai",
    role: "Engineering",
    blurb: "Reads code like a maintainer — traces it, explains it, spots the bug.",
    hue: "#9c8dff",
    desk: { x: 77, y: 32 },
  },
  vera: {
    id: "vera",
    name: "Vera",
    role: "Files & Memory",
    blurb: "Knows where everything is, and what shape the mess is in.",
    hue: "#5df2c0",
    desk: { x: 23, y: 71 },
  },
  orion: {
    id: "orion",
    name: "Orion",
    role: "Operations",
    blurb: "Watches the machine itself — the hands of the system.",
    hue: "#ffc46b",
    desk: { x: 77, y: 71 },
  },
};

export const AGENT_LIST: AgentMeta[] = [
  AGENTS.aria,
  AGENTS.kai,
  AGENTS.vera,
  AGENTS.orion,
];

/** Where the crew converges when they sync with the core. */
export const CORE_POINT = { x: 50, y: 51 };
