import React from "react";

// Isometric cube (the box every session runs in) with a tick on its front face (the second, and the verified receipt).
// viewBox 0 0 100 100. tone "light" sits on light backgrounds, "dark" on black.
type Props = { size: number; tone?: "light" | "dark"; assemble?: number; tick?: number; id?: string };

const TOP = "50,14 80,31 50,48 20,31";
const LEFT = "20,31 50,48 50,86 20,69";
const RIGHT = "50,48 80,31 80,69 50,86";
const TICK = "M56 63.6 L62.6 68.2 L74.6 44.7";
const TICK_LEN = 34;

export const CubeMark: React.FC<Props> = ({ size, tone = "light", assemble = 1, tick = 1, id = "m" }) => {
  const a = Math.max(0, Math.min(1, assemble));
  const face = (dx: number, dy: number, delay: number) => {
    const p = Math.max(0, Math.min(1, (a - delay) / (1 - delay)));
    const e = 1 - Math.pow(1 - p, 3);
    return { transform: `translate(${dx * 14 * (1 - e)}px, ${dy * 14 * (1 - e)}px)`, opacity: Math.min(1, p * 1.6) };
  };
  const c = tone === "light"
    ? { top: ["#FFFFFF", "#E9E9E9"], left: ["#D4D4D4", "#B5B5B5"], right: ["#2A2A2A", "#0E0E0E"], edge: "#111111", tick: "#FFFFFF", hi: "rgba(255,255,255,.9)" }
    : { top: ["#FFFFFF", "#E2E2E2"], left: ["#C9C9C9", "#9E9E9E"], right: ["#3A3A3A", "#1C1C1C"], edge: "#000000", tick: "#FFFFFF", hi: "rgba(255,255,255,.95)" };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${id}t`} x1="20" y1="14" x2="80" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor={c.top[0]} /><stop offset="1" stopColor={c.top[1]} /></linearGradient>
        <linearGradient id={`${id}l`} x1="20" y1="31" x2="50" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor={c.left[0]} /><stop offset="1" stopColor={c.left[1]} /></linearGradient>
        <linearGradient id={`${id}r`} x1="50" y1="31" x2="80" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor={c.right[0]} /><stop offset="1" stopColor={c.right[1]} /></linearGradient>
      </defs>
      <g style={face(0, -1, 0)}>
        <polygon points={TOP} fill={`url(#${id}t)`} stroke={c.edge} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M24.5 31 L50 16.4 L75.5 31" stroke={c.hi} strokeWidth="1.2" strokeLinecap="round" opacity=".8" />
      </g>
      <g style={face(-1, 0.6, 0.15)}>
        <polygon points={LEFT} fill={`url(#${id}l)`} stroke={c.edge} strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      <g style={face(1, 0.6, 0.3)}>
        <polygon points={RIGHT} fill={`url(#${id}r)`} stroke={c.edge} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={TICK} stroke={c.tick} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={TICK_LEN} strokeDashoffset={TICK_LEN * (1 - Math.max(0, Math.min(1, tick)))} />
      </g>
    </svg>
  );
};

export const Wordmark: React.FC<{ height: number; font: string; color?: string; tone?: "light" | "dark"; gap?: number }> = ({ height, font, color = "#111111", tone = "light", gap = 0.28 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: height * gap }}>
    <CubeMark size={height} tone={tone} id={`w${tone}`} />
    <span style={{ fontFamily: font, fontWeight: 700, fontSize: height * 0.62, letterSpacing: "-0.025em", color, lineHeight: 1 }}>Tickbox</span>
  </div>
);
