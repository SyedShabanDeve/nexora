import type { AgentId } from "../../shared/types";
import { PERSONAS } from "./personas";

/**
 * Picks which resident handles a request.
 *
 * This is deliberately a local heuristic rather than a model call: routing
 * every message through an extra round trip would add a second of latency and
 * a token bill to something a keyword score gets right most of the time. When
 * the score is genuinely ambiguous we fall back to Aria, who is the best
 * generalist of the four.
 */

const ORDER: AgentId[] = ["kai", "vera", "orion", "aria"];

export function route(prompt: string, pinned?: AgentId): AgentId {
  if (pinned) return pinned;

  const text = prompt.toLowerCase();

  // An explicit name always wins — "Vera, find my invoices" means Vera.
  for (const id of ORDER) {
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
