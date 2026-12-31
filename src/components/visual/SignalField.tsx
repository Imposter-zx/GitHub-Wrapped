"use client";

/**
 * Generative decorative Signal Field visual for the Digital Observatory hero.
 * Purely atmospheric — never represents actual user statistics.
 */
const SIGNAL_NODES = [
  { cx: 68, cy: 52, r: 3, color: "#C7F36B", delay: "0s" },
  { cx: 142, cy: 84, r: 2.5, color: "#9B83FF", delay: "0.6s" },
  { cx: 224, cy: 48, r: 3.5, color: "#FF927D", delay: "1.1s" },
  { cx: 296, cy: 112, r: 2.5, color: "#C7F36B", delay: "0.3s" },
  { cx: 112, cy: 164, r: 3, color: "#67E8F9", delay: "1.4s" },
  { cx: 204, cy: 188, r: 4, color: "#C7F36B", delay: "0.9s" },
  { cx: 288, cy: 204, r: 3, color: "#9B83FF", delay: "1.7s" },
  { cx: 158, cy: 256, r: 2.5, color: "#FF927D", delay: "0.4s" },
  { cx: 248, cy: 278, r: 3, color: "#C7F36B", delay: "1.2s" },
];

const LATTICE_CELLS = Array.from({ length: 84 }, (_, idx) => {
  const col = idx % 12;
  const row = Math.floor(idx / 12);
  const pattern = (col * 7 + row * 11) % 13;
  const opacity =
    pattern === 0 || pattern === 5
      ? 0.72
      : pattern < 4
        ? 0.34
        : pattern < 7
          ? 0.14
          : 0.05;
  const fill =
    pattern === 0
      ? "#C7F36B"
      : pattern === 5
        ? "#9B83FF"
        : pattern === 2
          ? "#FF927D"
          : "#F1F4EB";
  return {
    x: 42 + col * 24,
    y: 74 + row * 24,
    opacity,
    fill,
  };
});

export function SignalField() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[420px] select-none"
    >
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[#0B1017]/90 p-5">
        <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
          <span>OBS // SIGNAL FIELD</span>
          <span className="text-[#C7F36B]">DECORATIVE TELEMETRY</span>
        </div>

        <svg
          viewBox="0 0 360 320"
          fill="none"
          className="h-auto w-full"
        >
          {/* Orbital rings */}
          <circle
            cx="180"
            cy="160"
            r="130"
            stroke="#F1F4EB"
            strokeOpacity="0.06"
            strokeDasharray="4 6"
          />
          <circle
            cx="180"
            cy="160"
            r="88"
            stroke="#9B83FF"
            strokeOpacity="0.16"
          />

          {/* Abstract contribution-inspired lattice */}
          {LATTICE_CELLS.map((cell, i) => (
            <rect
              key={i}
              x={cell.x}
              y={cell.y}
              width="14"
              height="14"
              rx="3"
              fill={cell.fill}
              fillOpacity={cell.opacity}
            />
          ))}

          {/* Constellation signal links */}
          <path
            d="M68 52 L142 84 L224 48 L296 112 L204 188 L112 164 Z"
            stroke="#C7F36B"
            strokeOpacity="0.24"
            strokeWidth="1"
          />
          <path
            d="M142 84 L204 188 L288 204 L248 278 L158 256"
            stroke="#9B83FF"
            strokeOpacity="0.28"
            strokeWidth="1"
          />

          {/* Animated signal nodes */}
          {SIGNAL_NODES.map((n, idx) => (
            <circle
              key={idx}
              cx={n.cx}
              cy={n.cy}
              r={n.r}
              fill={n.color}
              className="animate-signal-pulse"
              style={{
                transformOrigin: `${n.cx}px ${n.cy}px`,
                animationDelay: n.delay,
              }}
            />
          ))}
        </svg>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-[10px] text-[var(--text-muted)]">
          <span>UTC 00:00:00</span>
          <span>6 STORIES • PUBLIC REST</span>
        </div>
      </div>
    </div>
  );
}
