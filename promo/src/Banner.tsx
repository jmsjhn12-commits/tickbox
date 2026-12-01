import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadOutfit } from "@remotion/google-fonts/Outfit";
import { loadFont as loadDMMono } from "@remotion/google-fonts/DMMono";
import { CubeMark } from "./Logo";

export const outfit = loadOutfit("normal", { weights: ["300", "400", "500", "600"], subsets: ["latin"] }).fontFamily;
export const dmMono = loadDMMono("normal", { weights: ["300", "400", "500"], subsets: ["latin"] }).fontFamily;

const INK = "#111111", SUB = "#6B6B6B", BG = "#EDEDED", OK = "#22A06B";

// deterministic randomness so every render is identical
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- dotted landscape (same idea as the site's particle field, frozen) ---------- */
function Terrain({ w, h }: { w: number; h: number }) {
  const r = rng(7);
  const dots: React.ReactNode[] = [];
  const horizon = h * 0.5, f = h * 0.95, camH = 2.2, cx = w * 0.42;
  const height = (x: number, z: number) => Math.sin(x * 0.9 + 1.2) * 0.55 + Math.sin(z * 0.7 + x * 0.3) * 0.45 + Math.sin((x + z) * 1.7) * 0.12;
  const ROWS = 58, COLS = 210;
  for (let ri = 0; ri < ROWS; ri++) for (let c = 0; c < COLS; c++) {
    const zf = Math.min(1, Math.max(0, ri / (ROWS - 1) + (r() - 0.5) / ROWS));
    const z = 1 / (1 / 14 + (1 / 1.3 - 1 / 14) * zf);
    const u = (c + 0.5 + (r() - 0.5)) / COLS - 0.5;
    const x = u * z * (w / f) * 1.15, y = height(x, z);
    const sx = cx + (x * f) / z, sy = horizon + ((camH - y * 1.15) * f) / z * 0.5;
    if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
    const near = 1 - (z - 1.3) / 12.7, crest = Math.max(0, y) * 0.3;
    // thin out under the tagline so the type stays clean
    const right = sx > w * 0.6 ? Math.max(0.18, 1 - (sx - w * 0.6) / (w * 0.25)) : 1;
    const a = Math.min(0.62, (0.07 + near * 0.48 + crest) * right);
    if (a < 0.04) continue;
    const s = 0.55 + near * 1.3;
    dots.push(<rect key={`${ri}-${c}`} x={sx} y={sy} width={s} height={s} fill={INK} opacity={a} />);
  }
  const stars = Array.from({ length: 60 }, (_, i) => <circle key={`s${i}`} cx={r() * w} cy={r() * h * 0.45} r={0.4 + r() * 1.1} fill={INK} opacity={0.15 + r() * 0.35} />);
  return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>{stars}{dots}</svg>;
}

/* ---------- isometric machined cube with a glowing core ---------- */
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
function IsoCube({ cx, cy, s }: { cx: number; cy: number; s: number }) {
  // world (x, y, z) in cubie units, origin at the cube's centre
  const P = (x: number, y: number, z: number) => [cx + (x - y) * C30 * s, cy + (x + y) * S30 * s - z * s] as const;
  const poly = (pts: (readonly [number, number])[]) => pts.map((p) => p.join(",")).join(" ");
  const shrink = (pts: [number, number, number][], k = 0.84) => {
    const m = pts.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
    return pts.map((p) => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k, m[2] + (p[2] - m[2]) * k] as [number, number, number]);
  };
  const tiles: React.ReactNode[] = [];
  const lit = new Set(["t-1-1", "l-0-2", "r-2-1", "t-0-2"]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const a = -1.5 + i, b = -1.5 + j;
    // top (z = +1.5)
    tiles.push(<polygon key={`t${i}${j}`} points={poly(shrink([[a, b, 1.5], [a + 1, b, 1.5], [a + 1, b + 1, 1.5], [a, b + 1, 1.5]]).map((p) => P(...p)))}
      fill={lit.has(`t-${i}-${j}`) ? "url(#tTopLit)" : "url(#tTop)"} stroke="rgba(255,255,255,.22)" strokeWidth="1" />);
    // front-left (y = +1.5): x along i, z along j
    const zb = -1.5 + j;
    tiles.push(<polygon key={`l${i}${j}`} points={poly(shrink([[a, 1.5, zb], [a + 1, 1.5, zb], [a + 1, 1.5, zb + 1], [a, 1.5, zb + 1]]).map((p) => P(...p)))}
      fill={lit.has(`l-${i}-${j}`) ? "url(#tLeftLit)" : "url(#tLeft)"} stroke="rgba(255,255,255,.16)" strokeWidth="1" />);
    // front-right (x = +1.5): y along i, z along j
    tiles.push(<polygon key={`r${i}${j}`} points={poly(shrink([[1.5, a, zb], [1.5, a + 1, zb], [1.5, a + 1, zb + 1], [1.5, a, zb + 1]]).map((p) => P(...p)))}
      fill={lit.has(`r-${i}-${j}`) ? "url(#tRightLit)" : "url(#tRight)"} stroke="rgba(255,255,255,.12)" strokeWidth="1" />);
  }
  // silhouette hexagon behind the tiles: dark backing, then the core glow on top of it (shows through the seams)
  const hex = [P(-1.5, -1.5, 1.5), P(1.5, -1.5, 1.5), P(1.5, -1.5, -1.5), P(1.5, 1.5, -1.5), P(-1.5, 1.5, -1.5), P(-1.5, 1.5, 1.5)];
  const [ox, oy] = P(0, 0, 0);
  // the brand tick on the centre tile of the right face
  const tc = (u: number, v: number) => P(1.5, 0.5 - u, -0.5 + v);
  const tick = [tc(0.18, 0.5), tc(0.42, 0.28), tc(0.86, 0.82)];
  return (
    <svg width={1500} height={500} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs>
        <linearGradient id="tTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a4a50" /><stop offset="1" stopColor="#202024" /></linearGradient>
        <linearGradient id="tTopLit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a8a92" /><stop offset="1" stopColor="#3a3a40" /></linearGradient>
        <linearGradient id="tLeft" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#2a2a2e" /><stop offset="1" stopColor="#0f0f11" /></linearGradient>
        <linearGradient id="tLeftLit" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#5a5a62" /><stop offset="1" stopColor="#1d1d21" /></linearGradient>
        <linearGradient id="tRight" x1="1" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#18181b" /><stop offset="1" stopColor="#060607" /></linearGradient>
        <linearGradient id="tRightLit" x1="1" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#3a3a41" /><stop offset="1" stopColor="#0d0d0f" /></linearGradient>
        <radialGradient id="core"><stop offset="0" stopColor="#ffffff" /><stop offset=".35" stopColor="#f3f5ff" stopOpacity=".95" /><stop offset=".7" stopColor="#dfe3ee" stopOpacity=".35" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
        <radialGradient id="bloom"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".5" stopColor="#fff" stopOpacity=".18" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <ellipse cx={ox} cy={oy + s * 2.55} rx={s * 2.4} ry={s * 0.34} fill="#000" opacity=".22" filter="url(#soft)" />
      <polygon points={poly(hex)} fill="#09090b" />
      <circle cx={ox} cy={oy - s * 0.15} r={s * 1.75} fill="url(#core)" />
      {tiles}
      <polyline points={poly(tick)} fill="none" stroke="#fff" strokeWidth={s * 0.11} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={ox} cy={oy - s * 0.2} r={s * 1.25} fill="url(#bloom)" style={{ mixBlendMode: "screen" }} />
    </svg>
  );
}

/* ---------- orbit ellipse with beads ---------- */
function Orbit({ cx, cy, rx, ry, rot, beads }: { cx: number; cy: number; rx: number; ry: number; rot: number; beads: number[] }) {
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth="1.4" opacity=".85" />
      {beads.map((b, i) => (
        <g key={i}>
          <circle cx={cx + Math.cos(b) * rx} cy={cy + Math.sin(b) * ry} r={i === 0 ? 9 : 6} fill={INK} />
          <circle cx={cx + Math.cos(b) * rx - 2.5} cy={cy + Math.sin(b) * ry - 2.5} r={i === 0 ? 2.6 : 1.8} fill="#fff" opacity=".7" />
        </g>
      ))}
    </g>
  );
}

const mono = (size: number, color = INK, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: dmMono, fontSize: size, color, ...extra });

export const XBannerV2: React.FC = () => {
  const W = 1500, H = 500;
  const cx = 468, cy = 248, s = 54; // cube centre and cubie size
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden", fontFamily: outfit }}>
      {/* light pools */}
      <AbsoluteFill style={{ background: `radial-gradient(520px 340px at ${cx}px ${cy}px, #ffffff 0%, rgba(255,255,255,0) 70%), radial-gradient(600px 400px at 1240px 230px, #f7f7f7 0%, rgba(247,247,247,0) 70%)` }} />
      {/* dot grid */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(0,0,0,.07) 1px, transparent 1.2px)", backgroundSize: "22px 22px", maskImage: "linear-gradient(90deg, #000 0%, #000 55%, transparent 80%)" }} />
      <Terrain w={W} h={H} />

      {/* wireframe tunnel behind the cube */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g fill="none" stroke={INK}>
          {[300, 250, 206, 168, 136, 110, 88, 70].map((r, i) => (
            <ellipse key={r} cx={cx} cy={cy - 14 - i * 5} rx={r} ry={r * 0.9} strokeWidth=".9" opacity={0.05 + i * 0.013} />
          ))}
          {Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2;
            return <path key={i} d={`M${cx + Math.cos(a) * 70} ${cy - 49 + Math.sin(a) * 63} Q${cx + Math.cos(a + 0.22) * 190} ${cy - 20 + Math.sin(a + 0.22) * 170} ${cx + Math.cos(a + 0.32) * 300} ${cy - 14 + Math.sin(a + 0.32) * 270}`} strokeWidth=".8" opacity=".07" />;
          })}
        </g>
      </svg>

      {/* flow: terminal -> cube -> receipt -> chain (dashed rails) */}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <path d={`M190 176 C 200 250, 260 262, ${cx - 140} ${cy + 6}`} fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="5 6" opacity=".45" />
        <path d={`M${cx + 150} ${cy + 10} C 660 ${cy + 10}, 660 200, 706 196`} fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="5 6" opacity=".45" />
        <path d="M790 352 L 790 380" stroke={INK} strokeWidth="1.4" strokeDasharray="3 4" opacity=".45" />
      </svg>

      <IsoCube cx={cx} cy={cy} s={s} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Orbit cx={cx} cy={cy - 12} rx={232} ry={78} rot={-18} beads={[0.35, 3.7]} />
        <Orbit cx={cx} cy={cy - 12} rx={200} ry={60} rot={32} beads={[2.2, 5.2]} />
      </svg>

      {/* the agent's terminal (top-left, clear of the X avatar) */}
      <div style={{ position: "absolute", left: 64, top: 62, width: 250, borderRadius: 16, background: "#111", padding: "14px 16px", boxShadow: "0 1px 2px rgba(0,0,0,.08), 0 22px 44px -14px rgba(0,0,0,.35)", transform: "rotate(-2deg)" }}>
        <div style={{ display: "flex", gap: 5, marginBottom: 10 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 8, height: 8, borderRadius: 9, background: "rgba(255,255,255,.22)" }} />)}</div>
        <div style={mono(12, "rgba(255,255,255,.5)")}>$ npx tickbox run --cloud</div>
        <div style={mono(12, "#fff", { marginTop: 6 })}>✓ session opened <span style={{ color: "rgba(255,255,255,.5)" }}>0x7c9b…</span></div>
        <div style={mono(12, "#5ee0a0", { marginTop: 4 })}>⧗ 00:07 s · 0.0028 USDG</div>
      </div>
      {/* code packets on the rail */}
      {[["print(6*7)", 176, 206], ["import csv", 232, 246]].map(([t, x, y]) => (
        <div key={t as string} style={{ position: "absolute", left: x as number, top: y as number, ...mono(11, "#fff"), background: INK, padding: "3px 7px", borderRadius: 6, boxShadow: "0 6px 14px -6px rgba(0,0,0,.4)" }}>{t}</div>
      ))}
      {/* seconds pill above the cube */}
      <div style={{ position: "absolute", left: cx - 82, top: 40, display: "flex", alignItems: "center", gap: 8, background: "#fff", borderRadius: 999, padding: "7px 14px", boxShadow: "0 1px 2px rgba(0,0,0,.05), 0 14px 30px -12px rgba(0,0,0,.25)", ...mono(13) }}>
        <span style={{ width: 7, height: 7, borderRadius: 9, background: OK }} /> 0.0004 USDG / s
      </div>

      {/* receipt printing out of the box */}
      <div style={{ position: "absolute", left: 706, top: 150, width: 170, borderRadius: 16, background: "#fff", padding: "13px 14px", transform: "rotate(-4deg)", boxShadow: "0 1px 2px rgba(0,0,0,.05), 0 24px 44px -16px rgba(0,0,0,.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={mono(9.5, SUB, { letterSpacing: ".14em" })}>RECEIPT · V1</span>
          <span style={{ width: 20, height: 20, borderRadius: 20, background: OK, color: "#fff", display: "grid", placeItems: "center", fontSize: 11 }}>✓</span>
        </div>
        {[["seconds", "7"], ["paid", "0.0028"], ["refund", "0.0172"], ["sig", "ed25519 ✓"]].map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed #e4e4e4", padding: "5px 0", ...mono(11) }}><span style={{ color: SUB }}>{k}</span><span>{v}</span></div>
        ))}
      </div>
      {/* anchored on chain: linked blocks */}
      <div style={{ position: "absolute", left: 712, top: 384, display: "flex", alignItems: "center" }}>
        {[0, 1, 2, 3].map((i) => (
          <React.Fragment key={i}>
            {i > 0 && <span style={{ width: 12, height: 2, background: INK, opacity: 0.7, flexShrink: 0 }} />}
            <span style={{ width: 26, height: 26, borderRadius: 7, background: i === 3 ? INK : "#fff", border: `1.5px solid ${INK}`, boxShadow: "0 6px 14px -8px rgba(0,0,0,.35)", display: "grid", placeItems: "center", color: "#fff", fontSize: 11 }}>{i === 3 ? "✓" : ""}</span>
          </React.Fragment>
        ))}
        <span style={{ marginLeft: 10, background: "#fff", borderRadius: 999, padding: "4px 10px", boxShadow: "0 6px 14px -8px rgba(0,0,0,.3)", ...mono(10.5, INK, { letterSpacing: ".06em" }) }}>anchored · Robinhood Chain</span>
      </div>

      {/* tagline, right-aligned */}
      <div style={{ position: "absolute", right: 64, top: 118, textAlign: "right" }}>
        <div style={mono(12.5, SUB, { letterSpacing: ".2em", textTransform: "uppercase" })}>per-second compute for AI agents</div>
        <div style={{ marginTop: 14, fontSize: 66, fontWeight: 500, letterSpacing: "-0.03em", lineHeight: 1.0, color: INK }}>Compute that ticks</div>
        <div style={{ fontSize: 66, fontWeight: 500, letterSpacing: "-0.03em", lineHeight: 1.08, color: INK }}>
          by the <span style={{ background: "linear-gradient(180deg, #111 18%, rgba(17,17,17,.5) 58%, rgba(17,17,17,.06) 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>second.</span>
        </div>
        <div style={{ marginTop: 18, fontSize: 19, color: SUB, fontWeight: 400 }}>Sealed sandboxes · paid in USDG · receipts on chain</div>
      </div>

      {/* domain, bottom-right corner */}
      <div style={{ position: "absolute", right: 48, bottom: 30, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={mono(12, SUB, { letterSpacing: ".1em" })}>$TICK</span>
        <span style={{ width: 1, height: 16, background: "#c9c9c9" }} />
        <CubeMark size={24} id="bd" />
        <span style={mono(19, INK, { fontWeight: 500, letterSpacing: "-0.01em" })}>tickbox.cloud</span>
      </div>
    </AbsoluteFill>
  );
};

/* wordmark in the site's new typeface */
export const WordmarkOutfit: React.FC<{ tone: "light" | "dark" }> = ({ tone }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 84 }}>
      <CubeMark size={300} tone={tone} id={`wo${tone}`} />
      <span style={{ fontFamily: outfit, fontWeight: 600, fontSize: 196, letterSpacing: "-0.03em", color: tone === "light" ? INK : "#fff", lineHeight: 1 }}>Tickbox</span>
    </div>
  </AbsoluteFill>
);
