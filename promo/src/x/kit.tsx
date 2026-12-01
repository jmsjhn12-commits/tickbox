import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { outfit, dmMono } from "../Banner";
import { CubeMark } from "../Logo";

export { outfit, dmMono };
export const K = {
  ink: "#111111", sub: "#6B6B6B", bg: "#EDEDED", ok: "#22A06B", okD: "#5EE0A0",
  night: "#060607", night2: "#0E0E10", white: "#FFFFFF", dim: "rgba(255,255,255,.55)", faint: "rgba(255,255,255,.28)",
};
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
/** 0→1 between frames a and b, eased */
export const prog = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const mono = (size: number, color: string, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: dmMono, fontSize: size, color, ...extra });

/* ---------------- cinematic stage ---------------- */
/** Dotted landscape that drifts toward the camera. dark = white dots on black. */
export const Terrain: React.FC<{ w: number; h: number; t?: number; dark?: boolean; horizon?: number; alpha?: number; rows?: number; cols?: number; seed?: number }> = ({ w, h, t = 0, dark = true, horizon = 0.56, alpha = 1, rows = 44, cols = 130, seed = 7 }) => {
  const r = rng(seed);
  const col = dark ? "#FFFFFF" : K.ink;
  const hz = h * horizon, f = h * 0.9, camH = 2.1, cx = w * 0.5;
  const height = (x: number, z: number) => Math.sin(x * 0.9 + 1.2) * 0.55 + Math.sin(z * 0.7 + x * 0.3) * 0.45 + Math.sin((x + z) * 1.7) * 0.12;
  const dots: React.ReactNode[] = [];
  for (let ri = 0; ri < rows; ri++) {
    const jitter = (r() - 0.5) / rows;
    for (let c = 0; c < cols; c++) {
      const jx = r() - 0.5;
      const zf = (((ri / rows + jitter - t * 0.06) % 1) + 1) % 1; // rows slide forward over time
      const z = 1 / (1 / 16 + (1 / 1.2 - 1 / 16) * zf);
      const u = (c + 0.5 + jx) / cols - 0.5;
      const x = u * z * (w / f) * 1.2, y = height(x, z);
      const sx = cx + (x * f) / z, sy = hz + ((camH - y * 1.15) * f) / z * 0.5;
      if (sx < 0 || sx > w || sy < hz - 40 || sy > h) continue;
      const near = 1 - (z - 1.2) / 14.8;
      const fadeIn = clamp(zf * 6); // fade where rows wrap at the horizon
      const a = Math.min(0.7, 0.05 + near * 0.5 + Math.max(0, y) * 0.25) * fadeIn * alpha;
      if (a < 0.03) continue;
      const s = 0.7 + near * 1.8;
      dots.push(<rect key={`${ri}-${c}`} x={sx} y={sy} width={s} height={s} fill={col} opacity={a} />);
    }
  }
  return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>{dots}</svg>;
};

export const Stars: React.FC<{ w: number; h: number; n?: number; dark?: boolean; t?: number; seed?: number }> = ({ w, h, n = 70, dark = true, t = 0, seed = 3 }) => {
  const r = rng(seed);
  return (
    <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: n }, (_, i) => {
        const x = r() * w, y = r() * h * 0.5, rad = 0.5 + r() * 1.3, ph = r() * 6.28;
        return <circle key={i} cx={x} cy={y} r={rad} fill={dark ? "#fff" : K.ink} opacity={(0.15 + r() * 0.4) * (0.65 + 0.35 * Math.sin(t * 2 + ph))} />;
      })}
    </svg>
  );
};

/** film grain + vignette + optional letterbox: the "cinematic" finish on every frame */
export const Finish: React.FC<{ dark?: boolean; grain?: number; letterbox?: number }> = ({ dark = true, grain = 0.09, letterbox = 0 }) => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: dark ? "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(0,0,0,.5) 100%)" : "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.12) 100%)", pointerEvents: "none" }} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, opacity: grain, mixBlendMode: dark ? "screen" : "multiply" }}>
        <filter id={`g${f % 6}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 6} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter={`url(#g${f % 6})`} />
      </svg>
      {letterbox > 0 && <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: letterbox, background: "#000" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: letterbox, background: "#000" }} />
      </>}
    </>
  );
};

/** dark stage: night background, glow pool, terrain, stars, grain */
export const NightStage: React.FC<{ children?: React.ReactNode; glow?: [number, number]; glowR?: number; terrain?: boolean; horizon?: number; drift?: boolean; letterbox?: number; still?: boolean }> = ({ children, glow = [540, 470], glowR = 520, terrain = true, horizon = 0.6, drift = true, letterbox = 0, still }) => {
  const f = useCurrentFrame(); const { fps, width, height } = useVideoConfig();
  const t = still ? 0 : f / fps;
  return (
    <AbsoluteFill style={{ background: K.night, overflow: "hidden", fontFamily: outfit, color: "#fff" }}>
      <AbsoluteFill style={{ background: `radial-gradient(${glowR}px ${glowR * 0.8}px at ${glow[0]}px ${glow[1]}px, rgba(255,255,255,.13) 0%, rgba(255,255,255,0) 70%)` }} />
      <Stars w={width} h={height} t={t} />
      {terrain && <Terrain w={width} h={height} t={drift ? t : 0} horizon={horizon} />}
      {children}
      <Finish letterbox={letterbox} grain={still ? 0.06 : 0.09} />
    </AbsoluteFill>
  );
};

/** light stage, same look as the site */
export const DayStage: React.FC<{ children?: React.ReactNode; terrain?: boolean; horizon?: number; still?: boolean }> = ({ children, terrain = true, horizon = 0.62, still }) => {
  const f = useCurrentFrame(); const { fps, width, height } = useVideoConfig();
  const t = still ? 0 : f / fps;
  return (
    <AbsoluteFill style={{ background: K.bg, overflow: "hidden", fontFamily: outfit, color: K.ink }}>
      <AbsoluteFill style={{ background: "radial-gradient(620px 480px at 50% 40%, #ffffff 0%, rgba(255,255,255,0) 70%)" }} />
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.07) 1px, transparent 1.3px)", backgroundSize: "26px 26px", maskImage: "linear-gradient(180deg,#000 0%,#000 50%,transparent 80%)" }} />
      {terrain && <Terrain w={width} h={height} t={t} dark={false} horizon={horizon} alpha={0.8} />}
      {children}
      <Finish dark={false} grain={0.05} />
    </AbsoluteFill>
  );
};

/* ---------------- the machined cube ---------------- */
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
/** isometric 3×3 machined cube with glowing core. assemble 0→1 flies tiles in, glow 0→1 lights the core, spin turns the top layer. */
export const IsoCube: React.FC<{ cx: number; cy: number; s: number; w: number; h: number; assemble?: number; glow?: number; tick?: number; id?: string; shadow?: boolean }> = ({ cx, cy, s, w, h, assemble = 1, glow = 1, tick = 1, id = "c", shadow = true }) => {
  const P = (x: number, y: number, z: number) => [cx + (x - y) * C30 * s, cy + (x + y) * S30 * s - z * s] as const;
  const poly = (pts: (readonly [number, number])[]) => pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ");
  const r = rng(11);
  const tiles: React.ReactNode[] = [];
  const lit = new Set(["t-1-1", "l-0-2", "r-2-1", "t-0-2", "l-2-0"]);
  const tile = (key: string, pts: [number, number, number][], fill: string, stroke: string, dir: [number, number, number]) => {
    const m = pts.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
    const delay = r() * 0.55;
    const p = clamp((assemble - delay) / (1 - delay));
    const e = 1 - Math.pow(1 - p, 3);
    const off = (1 - e) * 4.5;
    const k = 0.84;
    const q = pts.map((pt) => [m[0] + (pt[0] - m[0]) * k + dir[0] * off, m[1] + (pt[1] - m[1]) * k + dir[1] * off, m[2] + (pt[2] - m[2]) * k + dir[2] * off] as [number, number, number]);
    tiles.push(<polygon key={key} points={poly(q.map((pt) => P(...pt)))} fill={fill} stroke={stroke} strokeWidth="1" opacity={clamp(p * 1.8)} />);
  };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = -1.5 + i, b = -1.5 + j, zb = -1.5 + j;
    tile(`t${i}${j}`, [[a, b, 1.5], [a + 1, b, 1.5], [a + 1, b + 1, 1.5], [a, b + 1, 1.5]], lit.has(`t-${i}-${j}`) ? `url(#${id}tTL)` : `url(#${id}tT)`, "rgba(255,255,255,.22)", [0, 0, 1]);
    tile(`l${i}${j}`, [[a, 1.5, zb], [a + 1, 1.5, zb], [a + 1, 1.5, zb + 1], [a, 1.5, zb + 1]], lit.has(`l-${i}-${j}`) ? `url(#${id}tLL)` : `url(#${id}tL)`, "rgba(255,255,255,.16)", [0, 1, 0]);
    tile(`r${i}${j}`, [[1.5, a, zb], [1.5, a + 1, zb], [1.5, a + 1, zb + 1], [1.5, a, zb + 1]], lit.has(`r-${i}-${j}`) ? `url(#${id}tRL)` : `url(#${id}tR)`, "rgba(255,255,255,.12)", [1, 0, 0]);
  }
  const hex = [P(-1.5, -1.5, 1.5), P(1.5, -1.5, 1.5), P(1.5, -1.5, -1.5), P(1.5, 1.5, -1.5), P(-1.5, 1.5, -1.5), P(-1.5, 1.5, 1.5)];
  const [ox, oy] = P(0, 0, 0);
  const tc = (u: number, v: number) => P(1.5, 0.5 - u, -0.5 + v);
  const tk = [tc(0.18, 0.5), tc(0.42, 0.28), tc(0.86, 0.82)];
  const tkLen = s * 1.2;
  return (
    <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id={`${id}tT`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a4a50" /><stop offset="1" stopColor="#202024" /></linearGradient>
        <linearGradient id={`${id}tTL`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a8a92" /><stop offset="1" stopColor="#3a3a40" /></linearGradient>
        <linearGradient id={`${id}tL`} x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#2a2a2e" /><stop offset="1" stopColor="#0f0f11" /></linearGradient>
        <linearGradient id={`${id}tLL`} x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#5a5a62" /><stop offset="1" stopColor="#1d1d21" /></linearGradient>
        <linearGradient id={`${id}tR`} x1="1" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#18181b" /><stop offset="1" stopColor="#060607" /></linearGradient>
        <linearGradient id={`${id}tRL`} x1="1" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#3a3a41" /><stop offset="1" stopColor="#0d0d0f" /></linearGradient>
        <radialGradient id={`${id}core`}><stop offset="0" stopColor="#ffffff" /><stop offset=".35" stopColor="#f3f5ff" stopOpacity=".95" /><stop offset=".7" stopColor="#dfe3ee" stopOpacity=".35" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}bloom`}><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".5" stopColor="#fff" stopOpacity=".18" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id={`${id}soft`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={s * 0.25} /></filter>
      </defs>
      {shadow && <ellipse cx={ox} cy={oy + s * 2.55} rx={s * 2.4} ry={s * 0.34} fill="#000" opacity={0.35 * assemble} filter={`url(#${id}soft)`} />}
      <polygon points={poly(hex)} fill="#09090b" opacity={clamp(assemble * 2 - 1)} />
      <circle cx={ox} cy={oy - s * 0.15} r={s * 1.75} fill={`url(#${id}core)`} opacity={glow} />
      {tiles}
      <polyline points={poly(tk)} fill="none" stroke="#fff" strokeWidth={s * 0.11} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={tkLen} strokeDashoffset={tkLen * (1 - tick)} />
      <circle cx={ox} cy={oy - s * 0.2} r={s * 1.4} fill={`url(#${id}bloom)`} opacity={glow} style={{ mixBlendMode: "screen" }} />
    </svg>
  );
};

/** orbit ring with beads that travel around it */
export const Orbit: React.FC<{ cx: number; cy: number; rx: number; ry: number; rot: number; beads: number[]; t?: number; speed?: number; color?: string; opacity?: number }> = ({ cx, cy, rx, ry, rot, beads, t = 0, speed = 0.5, color = "#fff", opacity = 0.7 }) => (
  <g transform={`rotate(${rot} ${cx} ${cy})`} opacity={opacity}>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth="1.3" opacity=".55" />
    {beads.map((b, i) => {
      const a = b + t * speed;
      return <circle key={i} cx={cx + Math.cos(a) * rx} cy={cy + Math.sin(a) * ry} r={i === 0 ? 8 : 5.5} fill={color} />;
    })}
  </g>
);

/* ---------------- type ---------------- */
/** words rise out of a blur one by one. `~word` = faded gradient word (the site's accent). */
export const Words: React.FC<{ text: string; at: number; size: number; color?: string; weight?: number; stagger?: number; align?: "left" | "center" | "right"; style?: React.CSSProperties; lh?: number }> = ({ text, at, size, color = "#fff", weight = 500, stagger = 3, align = "left", style, lh = 1.02 }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const lines = text.split("\n");
  let idx = 0;
  return (
    <div style={{ fontFamily: outfit, fontSize: size, fontWeight: weight, letterSpacing: "-0.035em", lineHeight: lh, color, textAlign: align, ...style }}>
      {lines.map((ln, li) => (
        <div key={li}>
          {ln.split(" ").map((w, wi) => {
            const i = idx++;
            const p = spring({ frame: f - at - i * stagger, fps, config: { damping: 200, mass: 0.7 } });
            const fade = w.startsWith("~");
            const word = fade ? w.slice(1) : w;
            const g = color === "#fff" ? "linear-gradient(180deg,#fff 20%,rgba(255,255,255,.45) 60%,rgba(255,255,255,.08) 100%)" : "linear-gradient(180deg,#111 18%,rgba(17,17,17,.5) 58%,rgba(17,17,17,.06) 100%)";
            return (
              <span key={wi} style={{ display: "inline-block", marginRight: "0.24em", opacity: p, transform: `translateY(${(1 - p) * 0.45}em)`, filter: `blur(${(1 - p) * 10}px)`, ...(fade ? { background: g, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : {}) }}>{word}</span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Eyebrow: React.FC<{ children: React.ReactNode; dark?: boolean; at?: number; style?: React.CSSProperties }> = ({ children, dark = true, at = 0, style }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 14);
  return <div style={{ ...mono(22, dark ? K.dim : K.sub, { letterSpacing: ".22em", textTransform: "uppercase" }), opacity: p, transform: `translateY(${(1 - p) * 10}px)`, ...style }}>{children}</div>;
};

/** cube mark + tickbox.cloud (+ $TICK) */
export const BrandBar: React.FC<{ dark?: boolean; ticker?: boolean; at?: number; style?: React.CSSProperties }> = ({ dark = true, ticker = true, at = 0, style }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 16);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: p, ...style }}><div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 20px 10px 14px", borderRadius: 999, background: dark ? "rgba(6,6,7,.82)" : "rgba(237,237,237,.85)", border: dark ? "1px solid rgba(255,255,255,.08)" : "1px solid rgba(0,0,0,.06)" }}>
      <CubeMark size={40} tone={dark ? "dark" : "light"} id={`bb${dark ? "d" : "l"}`} />
      <span style={mono(27, dark ? "#fff" : K.ink, { fontWeight: 500, letterSpacing: "-0.01em" })}>tickbox.cloud</span>
      {ticker && <><span style={{ width: 1, height: 22, background: dark ? "rgba(255,255,255,.25)" : "#c9c9c9" }} /><span style={mono(22, dark ? K.dim : K.sub, { letterSpacing: ".1em" })}>$TICK</span></>}
    </div></div>
  );
};

/* ---------------- product pieces ---------------- */
export type TLine = { t: string; c?: string; at: number; type?: boolean };
/** terminal window; lines appear at their frame, `type` lines are typed out */
export const Terminal: React.FC<{ lines: TLine[]; width: number; size?: number; title?: string; style?: React.CSSProperties; light?: boolean }> = ({ lines, width, size = 22, title = "agent@box ~", style, light }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ width, borderRadius: 22, background: light ? "#111" : "rgba(18,18,20,.92)", border: "1px solid rgba(255,255,255,.1)", boxShadow: "0 1px 0 rgba(255,255,255,.06) inset, 0 40px 90px -30px rgba(0,0,0,.8)", overflow: "hidden", ...style }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 18px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 11, height: 11, borderRadius: 9, background: "rgba(255,255,255,.18)" }} />)}
        <span style={mono(15, "rgba(255,255,255,.35)", { marginLeft: 10 })}>{title}</span>
      </div>
      <div style={{ padding: "18px 22px 22px", minHeight: 40 }}>
        {lines.filter((l) => f >= l.at).map((l, i) => {
          const n = l.type ? Math.floor(clamp((f - l.at) / Math.max(1, l.t.length * 0.9)) * l.t.length) : l.t.length;
          const typing = l.type && n < l.t.length;
          return (
            <div key={i} style={{ ...mono(size, l.c ?? "#fff"), whiteSpace: "pre", lineHeight: 1.6 }}>
              {l.t.slice(0, n)}{typing && <span style={{ display: "inline-block", width: size * 0.55, height: size * 1.05, background: "#fff", verticalAlign: "-0.18em", marginLeft: 2, opacity: f % 16 < 9 ? 1 : 0 }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** seconds + USDG meter */
export const Meter: React.FC<{ seconds: number; rate?: number; width: number; max?: number; dark?: boolean; style?: React.CSSProperties }> = ({ seconds, rate = 0.0004, width, max = 10, dark = true, style }) => {
  const sec = Math.floor(seconds);
  const cells = 12, on = Math.min(cells, Math.round((seconds / max) * cells));
  return (
    <div style={{ width, borderRadius: 22, padding: "20px 24px", background: dark ? "rgba(255,255,255,.06)" : "#fff", border: `1px solid ${dark ? "rgba(255,255,255,.1)" : "#e4e4e4"}`, ...style }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={mono(18, dark ? K.dim : K.sub, { letterSpacing: ".16em" })}>METERING</span>
        <span style={mono(18, dark ? K.okD : K.ok)}>● live</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 10 }}>
        <span style={{ fontFamily: outfit, fontSize: 64, fontWeight: 500, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>00:{String(sec).padStart(2, "0")}<span style={{ opacity: 0.4 }}>s</span></span>
        <span style={mono(30, dark ? "#fff" : K.ink, { fontVariantNumeric: "tabular-nums" })}>{(sec * rate).toFixed(4)} <span style={{ opacity: 0.5 }}>USDG</span></span>
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
        {Array.from({ length: cells }, (_, i) => <span key={i} style={{ flex: 1, height: 10, borderRadius: 3, background: i < on ? (dark ? K.okD : K.ok) : dark ? "rgba(255,255,255,.1)" : "#ececec" }} />)}
      </div>
    </div>
  );
};

/** signed receipt card. `show` 0→1 reveals the rows one by one */
export const ReceiptCard: React.FC<{ width: number; show?: number; rows?: [string, string][]; stamp?: number; style?: React.CSSProperties; size?: number }> = ({ width, show = 1, rows, stamp = 1, style, size = 20 }) => {
  const R = rows ?? [["session", "0x08d1…0932"], ["worker", "python"], ["seconds", "7"], ["rate", "0.0004 USDG/s"], ["paid", "0.0028"], ["refund", "0.2372"], ["node sig", "ed25519"]];
  return (
    <div style={{ width, borderRadius: 24, background: "#fff", color: K.ink, padding: "24px 26px", boxShadow: "0 1px 2px rgba(0,0,0,.08), 0 50px 90px -30px rgba(0,0,0,.65)", ...style }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={mono(size * 0.8, K.sub, { letterSpacing: ".18em" })}>RECEIPT · V1</span>
        <span style={{ width: size * 1.6, height: size * 1.6, borderRadius: 99, background: K.ok, color: "#fff", display: "grid", placeItems: "center", fontSize: size * 0.9, transform: `scale(${stamp})`, opacity: clamp(stamp) }}>✓</span>
      </div>
      <div style={{ marginTop: 10 }}>
        {R.map(([k, v], i) => {
          const p = clamp(show * R.length - i);
          return (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed #e4e4e4", padding: `${size * 0.42}px 0`, opacity: p, transform: `translateX(${(1 - p) * 14}px)`, ...mono(size, K.ink) }}>
              <span style={{ color: K.sub }}>{k}</span><span>{v}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Pill: React.FC<{ children: React.ReactNode; dark?: boolean; style?: React.CSSProperties; dot?: string }> = ({ children, dark = true, style, dot }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 999, background: dark ? "rgba(255,255,255,.08)" : "#fff", border: `1px solid ${dark ? "rgba(255,255,255,.12)" : "#e4e4e4"}`, boxShadow: dark ? "none" : "0 10px 24px -14px rgba(0,0,0,.3)", ...mono(20, dark ? "#fff" : K.ink), ...style }}>
    {dot && <span style={{ width: 9, height: 9, borderRadius: 9, background: dot }} />}{children}
  </div>
);

/** fade a whole scene in and out inside a Sequence of length `dur` */
export const SceneFade: React.FC<{ dur: number; children: React.ReactNode; inF?: number; outF?: number }> = ({ dur, children, inF = 10, outF = 10 }) => {
  const f = useCurrentFrame();
  const o = Math.min(prog(f, 0, inF), 1 - prog(f, dur - outF, dur));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** slow camera push for the whole frame */
export const Push: React.FC<{ children: React.ReactNode; from?: number; to?: number; dur: number }> = ({ children, from = 1, to = 1.06, dur }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ transform: `scale(${interpolate(f, [0, dur], [from, to], { extrapolateRight: "clamp" })})` }}>{children}</AbsoluteFill>;
};
