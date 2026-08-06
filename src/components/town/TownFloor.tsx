import { AGENTS } from "@/lib/content";

/**
 * Top-down floor plan for Agent Town, drawn in a fixed 800×520 user space.
 * Four rooms around a cross-shaped corridor, with the system core sitting
 * at the intersection. All agent routing in <AgentTown> uses these numbers.
 */

export const W = 800;
export const H = 520;

export const CORRIDOR = {
  xMid: 400,
  topLane: 178, // walking lane for the two upper agents
  bottomLane: 345, // walking lane for the two lower agents
  coreTop: 228,
  coreBottom: 292,
};

export const SEATS: Record<string, { x: number; y: number; lane: number; approach: number }> = {
  aria: { x: 183, y: 165, lane: CORRIDOR.topLane, approach: CORRIDOR.coreTop },
  kai: { x: 617, y: 165, lane: CORRIDOR.topLane, approach: CORRIDOR.coreTop },
  vera: { x: 183, y: 380, lane: CORRIDOR.bottomLane, approach: CORRIDOR.coreBottom },
  orion: { x: 617, y: 380, lane: CORRIDOR.bottomLane, approach: CORRIDOR.coreBottom },
};

/* Desk + props per room. Top rooms have desks above the seat, bottom rooms below. */
const DESKS = [
  { id: "aria", x: 128, y: 84, flip: false },
  { id: "kai", x: 562, y: 84, flip: false },
  { id: "vera", x: 128, y: 402, flip: true },
  { id: "orion", x: 562, y: 402, flip: true },
];

const WALL = "rgba(255,255,255,0.11)";

function Desk({ x, y, hue, flip }: { x: number; y: number; hue: string; flip: boolean }) {
  // Monitor sits on the far edge of the desk, away from the seat.
  const monY = flip ? y + 40 : y + 4;
  return (
    <g>
      <rect x={x} y={y} width={110} height={54} rx={7} fill="#141d2c" stroke={WALL} />
      <rect x={x + 8} y={monY} width={44} height={10} rx={2.5} fill={hue} opacity={0.5} />
      <rect x={x + 58} y={monY} width={26} height={10} rx={2.5} fill="#233047" />
      <circle cx={x + 94} cy={flip ? y + 16 : y + 40} r={5} fill="#1c3a2c" />
      <circle cx={x + 94} cy={flip ? y + 16 : y + 40} r={2.4} fill="#3f7d5e" />
    </g>
  );
}

export default function TownFloor() {
  return (
    <g>
      <defs>
        <linearGradient id="tw-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d1522" />
          <stop offset="100%" stopColor="#080d16" />
        </linearGradient>
        <pattern id="tw-grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" fill="none" stroke="rgba(255,255,255,0.028)" strokeWidth="1" />
        </pattern>
        <radialGradient id="tw-corelight" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#45d9f8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#45d9f8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* floor */}
      <rect x={8} y={8} width={W - 16} height={H - 16} rx={16} fill="url(#tw-floor)" />
      <rect x={8} y={8} width={W - 16} height={H - 16} rx={16} fill="url(#tw-grid)" />
      <rect
        x={8}
        y={8}
        width={W - 16}
        height={H - 16}
        rx={16}
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth={1.5}
      />

      {/* corridor light pool */}
      <circle cx={400} cy={260} r={190} fill="url(#tw-corelight)" />

      {/* interior walls — gaps are doorways the agents actually walk through */}
      <g stroke={WALL} strokeWidth={2} strokeLinecap="round">
        {/* vertical, left of corridor */}
        <line x1={358} y1={8} x2={358} y2={150} />
        <line x1={358} y1={205} x2={358} y2={218} />
        <line x1={358} y1={302} x2={358} y2={318} />
        <line x1={358} y1={373} x2={358} y2={512} />
        {/* vertical, right of corridor */}
        <line x1={442} y1={8} x2={442} y2={150} />
        <line x1={442} y1={205} x2={442} y2={218} />
        <line x1={442} y1={302} x2={442} y2={318} />
        <line x1={442} y1={373} x2={442} y2={512} />
        {/* horizontal corridor edges */}
        <line x1={8} y1={218} x2={358} y2={218} />
        <line x1={442} y1={218} x2={792} y2={218} />
        <line x1={8} y1={302} x2={358} y2={302} />
        <line x1={442} y1={302} x2={792} y2={302} />
      </g>

      {/* doorway glow strips */}
      <g stroke="#45d9f8" strokeWidth={2} opacity={0.28} strokeLinecap="round">
        <line x1={358} y1={150} x2={358} y2={205} />
        <line x1={442} y1={150} x2={442} y2={205} />
        <line x1={358} y1={318} x2={358} y2={373} />
        <line x1={442} y1={318} x2={442} y2={373} />
      </g>

      {/* desks */}
      {DESKS.map((d) => {
        const agent = AGENTS.find((a) => a.id === d.id)!;
        return <Desk key={d.id} x={d.x} y={d.y} hue={agent.hue} flip={d.flip} />;
      })}

      {/* room props: server rack, archive shelves, meeting bench, plants */}
      <g opacity={0.85}>
        {/* TR — engineering rack */}
        <rect x={700} y={40} width={54} height={120} rx={6} fill="#131c2b" stroke={WALL} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={708} y={50 + i * 22} width={38} height={12} rx={2} fill="#1d2a3d" />
        ))}
        <circle cx={744} cy={56} r={2} fill="#9c8dff" />
        <circle cx={744} cy={100} r={2} fill="#5df2c0" />

        {/* BL — archive shelving */}
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={48}
            y={330 + i * 26}
            width={130}
            height={16}
            rx={3}
            fill="#131c2b"
            stroke={WALL}
          />
        ))}

        {/* BR — ops bench */}
        <rect x={470} y={430} width={130} height={40} rx={7} fill="#131c2b" stroke={WALL} />
        <rect x={484} y={442} width={44} height={9} rx={2} fill="#ffc46b" opacity={0.4} />

        {/* TL — research board */}
        <rect x={44} y={40} width={90} height={58} rx={5} fill="#101a29" stroke={WALL} />
        <line x1={54} y1={56} x2={112} y2={56} stroke="#45d9f8" strokeWidth={1.5} opacity={0.5} />
        <line x1={54} y1={68} x2={96} y2={68} stroke="#45d9f8" strokeWidth={1.5} opacity={0.3} />
        <line x1={54} y1={80} x2={104} y2={80} stroke="#45d9f8" strokeWidth={1.5} opacity={0.2} />

        {/* plants */}
        {[
          [318, 46],
          [318, 474],
          [482, 46],
          [762, 474],
        ].map(([px, py], i) => (
          <g key={i}>
            <circle cx={px} cy={py} r={9} fill="#16281f" />
            <circle cx={px} cy={py} r={4.5} fill="#2f6b4d" />
          </g>
        ))}
      </g>
    </g>
  );
}
