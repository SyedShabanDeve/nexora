import type { AgentId } from "@shared/types";
import { AGENT_IDS, PERSONAS } from "./personas";

/**
 * Picks which resident answers.
 *
 * Same approach as the desktop orchestrator — a local keyword score rather
 * than a model call, because routing through an extra round trip would add a
 * second of latency and a token bill to something scoring gets right most of
 * the time. The cues differ from the desktop's: nobody on a phone is asking
 * about disk space.
 *
 * Kai is scored before Vera so that "fix my code" beats the bare "my " cue.
 */
const ORDER: AgentId[] = ["kai", "vera", "orion", "aria"];

export function route(prompt: string, pinned?: AgentId): AgentId {
  if (pinned) return pinned;

  const text = prompt.toLowerCase();

  // An explicit name always wins — "Vera, remember this" means Vera.
  for (const id of AGENT_IDS) {
    const name = PERSONAS[id].name.toLowerCase();
    if (new RegExp(`\\b${name}\\b`).test(text)) return id;
  }

  let best: AgentId = "aria";
  let bestScore = 0;

  for (const id of ORDER) {
    const score = PERSONAS[id].cues.reduce(
      (acc, cue) => (text.includes(cue) ? acc + cue.length : acc),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }

  return best;
}
