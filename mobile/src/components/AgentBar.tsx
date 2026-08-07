import type { AgentId } from "@shared/types";
import { AGENT_IDS, PERSONAS } from "@/lib/personas";

/**
 * Who answers. Left on "Auto" the router picks by what you asked; tapping a
 * name pins that agent until you unpin them.
 */
export default function AgentBar({
  pinned,
  active,
  onPin,
}: {
  pinned: AgentId | null;
  active: AgentId | null;
  onPin: (id: AgentId | null) => void;
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button
        onClick={() => onPin(null)}
        className={`shrink-0 rounded-full px-3 py-1.5 text-[0.72rem] font-medium transition-colors ${
          pinned === null ? "bg-white/[0.09] text-ink" : "text-faint active:bg-white/[0.04]"
        }`}
      >
        Auto
      </button>

      {AGENT_IDS.map((id) => {
        const agent = PERSONAS[id];
        const isPinned = pinned === id;
        const isActive = active === id;
        return (
          <button
            key={id}
            onClick={() => onPin(isPinned ? null : id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.72rem] font-medium transition-colors ${
              isPinned ? "text-void" : "text-ink-dim active:bg-white/[0.04]"
            }`}
            style={isPinned ? { background: agent.hue } : undefined}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${isActive ? "animate-pulse" : ""}`}
              style={{
                background: isPinned ? "rgba(5,6,10,0.55)" : agent.hue,
                boxShadow: isActive && !isPinned ? `0 0 8px ${agent.hue}` : undefined,
              }}
            />
            {agent.name}
          </button>
        );
      })}
    </div>
  );
}
