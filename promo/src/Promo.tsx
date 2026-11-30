import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { CubeMark, Wordmark } from "./Logo";
import { sans, mono, C, shadow } from "./fonts";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

// fades a scene in over its first frames and out over its last
const SceneFade: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10, dur - 10, dur], [0, 1, 1, 0], clamp);
  const y = interpolate(f, [0, 14], [24, 0], { ...clamp, easing: ease });
  const out = interpolate(f, [dur - 10, dur], [1, 0.97], clamp);
  return <AbsoluteFill style={{ opacity: o, transform: `translateY(${y}px) scale(${out})` }}>{children}</AbsoluteFill>;
};

const useSq = () => { const { width, height } = useVideoConfig(); return width / height < 1.3; };

const Rise: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 18], [0, 1], { ...clamp, easing: ease });
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, ...style }}>{children}</div>;
};

// line-by-line masked headline
const Headline: React.FC<{ lines: string[]; at: number; size: number; color?: string[] }> = ({ lines, at, size, color = [] }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ fontFamily: sans, fontWeight: 700, fontSize: size, letterSpacing: "-0.035em", lineHeight: 1.02 }}>
      {lines.map((l, i) => {
        const p = interpolate(f, [at + i * 7, at + i * 7 + 20], [0, 1], { ...clamp, easing: ease });
        return (
          <div key={i} style={{ overflow: "hidden", paddingBottom: size * 0.08 }}>
            <div style={{ transform: `translateY(${(1 - p) * 110}%)`, color: color[i] ?? C.ink }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
};

const Pill: React.FC<{ children: React.ReactNode; dark?: boolean; size?: number }> = ({ children, dark, size = 26 }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: `${size * 0.5}px ${size * 0.95}px`, borderRadius: 999,
    background: dark ? C.ink : C.card, color: dark ? "#fff" : C.ink, boxShadow: shadow, fontFamily: sans, fontWeight: 600, fontSize: size }}>{children}</div>
);

// 1 — logo assembles
const SceneLogo: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sq = useSq();
  const s = spring({ frame: f, fps, config: { damping: 200 } });
  const word = interpolate(f, [34, 56], [0, 1], { ...clamp, easing: ease });
  const size = sq ? 300 : 340;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 40 }}>
      <div style={{ transform: `scale(${0.85 + s * 0.15})`, filter: `drop-shadow(0 ${30 * s}px ${40 * s}px rgba(0,0,0,.18))` }}>
        <CubeMark size={size} assemble={interpolate(f, [0, 30], [0, 1], clamp)} tick={interpolate(f, [28, 46], [0, 1], { ...clamp, easing: ease })} id="intro" />
      </div>
      <div style={{ overflow: "hidden" }}>
        <div style={{ transform: `translateY(${(1 - word) * 100}%)`, fontFamily: sans, fontWeight: 700, fontSize: sq ? 120 : 140, letterSpacing: "-0.035em", color: C.ink, lineHeight: 1.05 }}>Tickbox</div>
      </div>
    </AbsoluteFill>
  );
};

// 2 — headline + ticking meter
const SceneTick: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sq = useSq();
  const secs = Math.max(0, Math.floor((f - 24) / fps * 3)); // a fast clock: three ticks per real second
  const usd = (secs * 0.0004).toFixed(4);
  const hh = `00:00:${String(secs).padStart(2, "0")}`;
  const ring = (f % (fps / 3)) / (fps / 3);
  return (
    <AbsoluteFill style={{ padding: sq ? 90 : 140, justifyContent: "center", gap: sq ? 56 : 64 }}>
      <Rise at={0}><Pill size={sq ? 24 : 26}><span style={{ width: 12, height: 12, borderRadius: 99, background: C.green }} /> Per-second compute for agents</Pill></Rise>
      <Headline lines={["Compute that ticks", "by the second."]} at={6} size={sq ? 112 : 150} color={[C.ink, "#8A8A8A"]} />
      <Rise at={30}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 36, padding: "26px 34px", borderRadius: 999, background: C.card, boxShadow: shadow }}>
          <svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" stroke={C.line} strokeWidth="5" fill="none" />
            <circle cx="22" cy="22" r="18" stroke={C.ink} strokeWidth="5" fill="none" strokeDasharray={113} strokeDashoffset={113 * (1 - ring)} transform="rotate(-90 22 22)" strokeLinecap="round" /></svg>
          <span style={{ fontFamily: mono, fontSize: sq ? 44 : 52, color: C.ink, fontWeight: 500 }}>{hh}</span>
          <span style={{ width: 2, height: 44, background: C.line }} />
          <span style={{ fontFamily: mono, fontSize: sq ? 44 : 52, color: C.ink, fontWeight: 600 }}>{usd}<span style={{ color: C.sub, fontSize: 28, marginLeft: 10 }}>USDG</span></span>
        </div>
      </Rise>
    </AbsoluteFill>
  );
};

// 3 — terminal run
const TERM_CMD = `npx tickbox run --cloud --worker python -- python3 -c "print(6*7)"`;
const TERM_OUT: [string, string][] = [
  ["✓ session opened   0x7f3a…c21e", "#8BE3B5"],
  ["42", "#FFFFFF"],
  ["⧗ metered     1s  ░░░░░░░░░░░░  0.0004 USDG", "#E9C46A"],
  ["✓ receipt signed   ~/.tickbox/receipts/0x7f3a….json", "#8BE3B5"],
  ["✓ settled 0.0004 USDG · refund 0.0496 USDG", "#8BE3B5"],
];
const SceneTerminal: React.FC = () => {
  const f = useCurrentFrame();
  const sq = useSq();
  const typed = Math.floor(interpolate(f, [18, 72], [0, TERM_CMD.length], clamp));
  const fs = sq ? 25 : 27;
  return (
    <AbsoluteFill style={{ padding: sq ? 80 : 110, flexDirection: sq ? "column" : "row", alignItems: sq ? "stretch" : "center", justifyContent: "center", gap: sq ? 50 : 70 }}>
      <div style={{ flex: sq ? "none" : "0 0 640px" }}>
        <Headline lines={sq ? ["One command.", "One sealed box.", "One receipt."] : ["One command.", "One sealed box.", "One signed receipt."]} at={0} size={sq ? 78 : 76} color={[C.ink, C.ink, "#8A8A8A"]} />
      </div>
      <Rise at={8} style={{ flex: 1 }}>
        <div style={{ background: "#111", borderRadius: 28, boxShadow: "0 30px 80px rgba(0,0,0,.25)", padding: "26px 34px 38px", fontFamily: mono, fontSize: fs, lineHeight: 1.6 }}>
          <div style={{ display: "flex", gap: 10, marginBottom: 22, alignItems: "center" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 15, height: 15, borderRadius: 99, background: c }} />)}
            <span style={{ color: "#777", fontSize: 20, marginLeft: 12 }}>terminal</span>
          </div>
          <div style={{ color: "#fff", whiteSpace: "pre-wrap" }}><span style={{ color: "#777" }}>$ </span>{TERM_CMD.slice(0, typed)}
            {typed < TERM_CMD.length && <span style={{ opacity: f % 16 < 8 ? 1 : 0 }}>▍</span>}</div>
          {TERM_OUT.map(([t, c], i) => {
            const at = 82 + i * 12;
            const o = interpolate(f, [at, at + 6], [0, 1], clamp);
            return <div key={i} style={{ color: c, opacity: o, transform: `translateX(${(1 - o) * -12}px)`, whiteSpace: "pre" }}>{t}</div>;
          })}
        </div>
      </Rise>
    </AbsoluteFill>
  );
};

// 4 — three principles
const FEATURES = [
  { k: "01", t: "Sealed sandbox", d: "No network. Read-only system. 150 MB, half a core. Deleted when it stops.", icon: "box" },
  { k: "02", t: "Pay per second", d: "0.0004 USDG per started second. The budget you don't use comes straight back.", icon: "clock" },
  { k: "03", t: "Proof at the end", d: "Every session ends in an ed25519-signed receipt anyone can verify.", icon: "check" },
];
const Icon: React.FC<{ k: string; s: number }> = ({ k, s }) => (
  <div style={{ width: s, height: s, borderRadius: s * 0.28, background: "linear-gradient(160deg,#FFFFFF,#E6E6E6)", boxShadow: "inset 0 2px 0 #fff, 0 10px 24px rgba(0,0,0,.10)", display: "grid", placeItems: "center" }}>
    {k === "box" ? <CubeMark size={s * 0.7} tick={0} id={`i${k}`} /> :
      <svg width={s * 0.55} height={s * 0.55} viewBox="0 0 24 24" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {k === "clock" ? <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> : <path d="m5 12.5 4.5 4.5L19 7.5" />}
      </svg>}
  </div>
);
const SceneFeatures: React.FC = () => {
  const sq = useSq();
  return (
    <AbsoluteFill style={{ padding: sq ? 70 : 120, justifyContent: "center", gap: sq ? 40 : 60 }}>
      <Headline lines={["Built for agents", "that pay their own way."]} at={0} size={sq ? 76 : 96} color={[C.ink, "#8A8A8A"]} />
      <div style={{ display: "flex", flexDirection: sq ? "column" : "row", gap: sq ? 20 : 32 }}>
        {FEATURES.map((x, i) => (
          <Rise key={x.k} at={14 + i * 8} style={{ flex: 1 }}>
            <div style={{ background: C.card, borderRadius: 32, boxShadow: shadow, padding: sq ? "26px 30px" : "40px 40px 44px", display: "flex", flexDirection: sq ? "row" : "column", gap: sq ? 26 : 28, alignItems: sq ? "center" : "flex-start", height: "100%" }}>
              <Icon k={x.icon} s={sq ? 86 : 104} />
              <div>
                <div style={{ fontFamily: mono, fontSize: 20, color: C.sub, marginBottom: 8 }}>{x.k}</div>
                <div style={{ fontFamily: sans, fontWeight: 700, fontSize: sq ? 38 : 44, letterSpacing: "-0.03em", color: C.ink }}>{x.t}</div>
                <div style={{ fontFamily: sans, fontSize: sq ? 24 : 27, color: C.sub, marginTop: 10, lineHeight: 1.4 }}>{x.d}</div>
              </div>
            </div>
          </Rise>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// 5 — MCP
const TOOLS = ["tickbox_run", "tickbox_session_open", "tickbox_exec", "tickbox_session_close", "tickbox_account", "tickbox_quote", "tickbox_verify", "tickbox_receipts"];
const SceneMcp: React.FC = () => {
  const f = useCurrentFrame();
  const sq = useSq();
  return (
    <AbsoluteFill style={{ padding: sq ? 80 : 140, justifyContent: "center", gap: 46 }}>
      <Rise at={0}><Pill size={24}>New · MCP server</Pill></Rise>
      <Headline lines={["Your agent rents", "the box itself."]} at={4} size={sq ? 96 : 120} color={[C.ink, "#8A8A8A"]} />
      <Rise at={22}>
        <div style={{ display: "inline-block", background: "#111", color: "#fff", borderRadius: 24, padding: "26px 36px", fontFamily: mono, fontSize: sq ? 28 : 36, boxShadow: "0 24px 60px rgba(0,0,0,.22)" }}>
          <span style={{ color: "#777" }}>$ </span>claude mcp add tickbox -- npx -y tickbox mcp
        </div>
      </Rise>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, maxWidth: sq ? 920 : 1500 }}>
        {TOOLS.map((t, i) => {
          const o = interpolate(f, [34 + i * 4, 44 + i * 4], [0, 1], { ...clamp, easing: ease });
          return <div key={t} style={{ opacity: o, transform: `scale(${0.8 + o * 0.2})`, padding: "12px 22px", borderRadius: 999, background: C.card, boxShadow: shadow, fontFamily: mono, fontSize: sq ? 22 : 26, color: C.ink }}>{t}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

// 6 — call to action
const SceneCta: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sq = useSq();
  const s = spring({ frame: f, fps, config: { damping: 14, mass: 0.8 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44 }}>
      <div style={{ transform: `scale(${s})` }}><Wordmark height={sq ? 150 : 170} font={sans} /></div>
      <Rise at={10}><div style={{ fontFamily: sans, fontWeight: 600, fontSize: sq ? 48 : 58, letterSpacing: "-0.03em", color: "#8A8A8A", textAlign: "center" }}>Compute that ticks by the second.</div></Rise>
      <Rise at={18} style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
        <Pill dark size={30}>tickbox.cloud</Pill>
        <Pill size={30}>$TICK · Robinhood Chain</Pill>
      </Rise>
      <Rise at={26}><div style={{ fontFamily: mono, fontSize: sq ? 24 : 28, color: C.sub }}>Free trial: your first 50 seconds are on us.</div></Rise>
    </AbsoluteFill>
  );
};

export const SCENES: [React.FC, number][] = [[SceneLogo, 75], [SceneTick, 105], [SceneTerminal, 180], [SceneFeatures, 120], [SceneMcp, 105], [SceneCta, 105]];
export const PROMO_FRAMES = SCENES.reduce((n, [, d]) => n + d, 0);

export const Promo: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: sans }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 70% 20%, #FFFFFF 0%, ${C.bg} 55%)` }} />
      {/* slow-turning cube watermark */}
      <div style={{ position: "absolute", right: -width * 0.08, bottom: -height * 0.12, opacity: 0.07, transform: `rotate(${f * 0.15}deg)` }}>
        <CubeMark size={Math.max(width, height) * 0.55} id="bg" />
      </div>
      {SCENES.map(([Scene, dur], i) => {
        const from = at; at += dur;
        return <Sequence key={i} from={from} durationInFrames={dur}><SceneFade dur={dur}><Scene /></SceneFade></Sequence>;
      })}
      {/* progress tick bar */}
      <div style={{ position: "absolute", left: 0, bottom: 0, height: 6, width: `${(f / PROMO_FRAMES) * 100}%`, background: C.ink }} />
    </AbsoluteFill>
  );
};
