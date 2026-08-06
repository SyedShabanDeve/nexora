import { m } from "motion/react";

const NODES = [
  { label: "Memory", y: 34, hue: "#45d9f8" },
  { label: "Skills", y: 82, hue: "#5df2c0" },
  { label: "Soul", y: 130, hue: "#9c8dff" },
  { label: "Settings", y: 178, hue: "#ffc46b" },
];

const HUB = { x: 196, y: 106 };
const CORE = { x: 300, y: 106 };

const FILL_BOX: React.CSSProperties = {
  transformBox: "fill-box",
  transformOrigin: "center",
};

/**
 * The system core readout: four subsystems feeding a single hub, with
 * packets visibly travelling the wires. This is the "you can watch it
 * think" panel.
 */
export default function CoreGraph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 380 212" className={className} aria-hidden>
      <defs>
        <radialGradient id="cg-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#eafcff" />
          <stop offset="35%" stopColor="#7fe9ff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#16bfe4" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* wires */}
      {NODES.map((n, i) => {
        const d = `M78 ${n.y} C 132 ${n.y}, 150 ${HUB.y}, ${HUB.x} ${HUB.y}`;
        return (
          <g key={n.label}>
            <path d={d} fill="none" stroke={n.hue} strokeWidth={1.1} opacity={0.28} />
            <m.path
              d={d}
              fill="none"
              stroke={n.hue}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeDasharray="14 150"
              initial={{ strokeDashoffset: 164 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: "linear",
                delay: i * 0.55,
              }}
            />
          </g>
        );
      })}

      {/* subsystem nodes */}
      {NODES.map((n) => (
        <g key={n.label}>
          <rect
            x={6}
            y={n.y - 13}
            width={72}
            height={26}
            rx={13}
            fill="#0d1420"
            stroke="rgba(255,255,255,0.10)"
          />
          <circle cx={20} cy={n.y} r={3.4} fill={n.hue} />
          <text
            x={31}
            y={n.y + 3.6}
            fontSize={9}
            fill="#b9c4d6"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {n.label}
          </text>
        </g>
      ))}

      {/* hub */}
      <circle cx={HUB.x} cy={HUB.y} r={5} fill="#7fe9ff" />
      <m.circle
        cx={HUB.x}
        cy={HUB.y}
        r={5}
        fill="none"
        stroke="#7fe9ff"
        strokeWidth={1}
        style={FILL_BOX}
        animate={{ scale: [1, 2.6], opacity: [0.7, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
      />
      <line
        x1={HUB.x}
        y1={HUB.y}
        x2={CORE.x - 34}
        y2={CORE.y}
        stroke="#7fe9ff"
        strokeWidth={1}
        opacity={0.4}
      />

      {/* the core */}
      <g transform={`translate(${CORE.x} ${CORE.y})`}>
        <circle r={52} fill="url(#cg-core)" opacity={0.55} />
        <m.g
          style={FILL_BOX}
          animate={{ rotate: 360 }}
          transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
        >
          <ellipse rx={40} ry={15} fill="none" stroke="#45d9f8" strokeWidth={0.9} opacity={0.55} />
          <ellipse
            rx={40}
            ry={15}
            fill="none"
            stroke="#9c8dff"
            strokeWidth={0.9}
            opacity={0.45}
            transform="rotate(62)"
          />
          <ellipse
            rx={40}
            ry={15}
            fill="none"
            stroke="#7fe9ff"
            strokeWidth={0.9}
            opacity={0.3}
            transform="rotate(-62)"
          />
        </m.g>
        <m.circle
          r={11}
          fill="#d9f8ff"
          style={FILL_BOX}
          animate={{ scale: [1, 1.14, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <text
          y={72}
          textAnchor="middle"
          fontSize={8.5}
          letterSpacing="0.22em"
          fill="#5df2c0"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          SYSTEM ACTIVE
        </text>
      </g>
    </svg>
  );
}
