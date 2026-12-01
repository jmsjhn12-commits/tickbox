import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CubeMark } from "../Logo";
import { K, NightStage, DayStage, IsoCube, Orbit, Words, Eyebrow, BrandBar, Terminal, Meter, ReceiptCard, Pill, SceneFade, Push, prog, clamp, mono, outfit, rng, type TLine } from "./kit";

const W = 1080;
const G = "rgba(255,255,255,.45)";
const ok = K.okD;

/* shared: the cube with orbits, centred */
const HeroCube: React.FC<{ cx?: number; cy?: number; s?: number; assemble?: number; glow?: number; t: number; orbits?: number; id?: string }> = ({ cx = 540, cy = 470, s = 70, assemble = 1, glow = 1, t, orbits = 1, id = "hc" }) => (
  <>
    <IsoCube cx={cx} cy={cy} s={s} w={W} h={W} assemble={assemble} glow={glow * (0.85 + 0.15 * Math.sin(t * 2.2))} id={id} />
    <svg width={W} height={W} style={{ position: "absolute", inset: 0, opacity: orbits }}>
      <Orbit cx={cx} cy={cy - 14} rx={s * 4.3} ry={s * 1.45} rot={-18} beads={[0.35, 3.7]} t={t} speed={0.45} />
      <Orbit cx={cx} cy={cy - 14} rx={s * 3.7} ry={s * 1.1} rot={32} beads={[2.2, 5.2]} t={t} speed={-0.35} />
    </svg>
  </>
);

const EndCard: React.FC<{ at: number; line?: string; sub?: string; ticker?: boolean }> = ({ at, line = "Compute that ticks\nby the ~second.", sub, ticker = true }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const p = spring({ frame: f - at, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ transform: `scale(${0.8 + 0.2 * p})`, opacity: p }}><CubeMark size={150} tone="dark" id="endm" tick={prog(f, at + 6, at + 26)} /></div>
      <Words text={line} at={at + 8} size={78} align="center" style={{ marginTop: 34 }} />
      {sub && <div style={{ ...mono(24, K.dim), marginTop: 22, opacity: prog(f, at + 22, at + 36) }}>{sub}</div>}
      <BrandBar at={at + 26} ticker={ticker} style={{ position: "absolute", bottom: 70 }} />
    </AbsoluteFill>
  );
};

/* ============ 01 · prelaunch teaser (12 s) ============ */
export const Teaser: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const sec = Math.floor(f / fps);
  return (
    <NightStage letterbox={interpolate(f, [0, 40, 320, 360], [120, 0, 0, 0], { extrapolateRight: "clamp" })} terrain horizon={0.84}>
      <Push dur={360} to={1.08}>
        <Sequence durationInFrames={100}>
          <SceneFade dur={100}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
              <div style={{ ...mono(150, "#fff", { letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }) }}>00:0{sec}</div>
              <div style={{ ...mono(22, K.dim, { letterSpacing: ".3em", marginTop: 16 }) }}>EVERY SECOND COUNTS</div>
            </AbsoluteFill>
          </SceneFade>
        </Sequence>
        <Sequence from={90} durationInFrames={190}>
          <SceneFade dur={190}>
            <HeroCube t={t} assemble={prog(f, 92, 160)} glow={prog(f, 130, 190)} orbits={prog(f, 150, 190)} cy={430} />
            <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 230 }}>
              <Words text={"Something is ~ticking."} at={70} size={84} align="center" />
            </AbsoluteFill>
          </SceneFade>
        </Sequence>
        <Sequence from={270} durationInFrames={90}>
          <SceneFade dur={90} outF={1}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
              <Eyebrow>For AI agents</Eyebrow>
              <Words text={"Sealed compute,\nbilled by the ~second."} at={4} size={88} align="center" style={{ marginTop: 26 }} />
              <div style={{ marginTop: 40, opacity: prog(f, 300, 320) }}><Pill dot={ok}>Public node · tickbox.cloud</Pill></div>
            </AbsoluteFill>
          </SceneFade>
        </Sequence>
      </Push>
    </NightStage>
  );
};

/* ============ 02 · launch demo + CA (22 s) ============ */
export const LaunchDemo: React.FC<{ ca: string }> = ({ ca }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const run0 = 70;
  const lines: TLine[] = [
    { t: "$ npx tickbox run --cloud -- python train.py", c: "#fff", at: run0, type: true },
    { t: "✓ session opened   0x08d1…0932", c: ok, at: run0 + 50 },
    { t: "  rate 0.0004 USDG/s · worker python", c: G, at: run0 + 56 },
    { t: "epoch 1/3  loss 0.412", c: "#ddd", at: run0 + 90 },
    { t: "epoch 2/3  loss 0.207", c: "#ddd", at: run0 + 140 },
    { t: "epoch 3/3  loss 0.118", c: "#ddd", at: run0 + 190 },
    { t: "▸ metered     7s  0.0028", c: "#f5c26b", at: run0 + 250 },
    { t: "✓ receipt signed   ~/.tickbox/receipts/0x08d1….json", c: ok, at: run0 + 262 },
    { t: "✓ settled 0.0028 · refund 0.2372", c: ok, at: run0 + 274 },
  ];
  const seconds = clamp((f - (run0 + 50)) / 200) * 7;
  const caShown = ca || "0x…  (CA goes here)";
  return (
    <NightStage terrain horizon={0.8} glow={[540, 560]}>
      <Sequence durationInFrames={70}>
        <SceneFade dur={70}>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <Words text={"Watch an agent\nrent a ~box."} at={4} size={96} align="center" />
          </AbsoluteFill>
        </SceneFade>
      </Sequence>
      <Sequence from={60} durationInFrames={460}>
        <SceneFade dur={460}>
          <div style={{ position: "absolute", left: 60, top: 60 }}><Eyebrow at={2}>Live demo · public node</Eyebrow></div>
          <Terminal lines={lines.map((l) => ({ ...l, at: l.at - 60 }))} width={960} size={23} style={{ position: "absolute", left: 60, top: 116 }} />
          <Meter seconds={seconds} width={470} max={7} style={{ position: "absolute", left: 60, top: 640, opacity: prog(f, run0 + 40, run0 + 60) }} />
          <div style={{ position: "absolute", left: 560, top: 600, transform: `rotate(${-1.5 + 3 * (1 - prog(f, 340, 380))}deg)`, opacity: prog(f, 330, 350) }}>
            <ReceiptCard width={460} show={prog(f, 335, 395)} stamp={spring({ frame: f - 395, fps, config: { damping: 9 } })} size={18} />
          </div>
          <div style={{ position: "absolute", left: 60, bottom: 66, opacity: prog(f, 400, 420) }}>
            <Pill dot={ok}>npx tickbox verify → ✓ signature valid</Pill>
          </div>
        </SceneFade>
      </Sequence>
      <Sequence from={510}>
        <SceneFade dur={150} outF={1}>
          <HeroCube t={t} cy={300} s={52} glow={1} id="lc" />
          <AbsoluteFill style={{ alignItems: "center", paddingTop: 520, flexDirection: "column" }}>
            <Words text={"$TICK is ~live."} at={6} size={104} align="center" />
            <div style={{ marginTop: 34, opacity: prog(f, 530, 550), transform: `translateY(${(1 - prog(f, 530, 550)) * 16}px)`, borderRadius: 22, border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.06)", padding: "18px 26px", display: "flex", gap: 18, alignItems: "center", maxWidth: 960 }}>
              <span style={mono(20, K.dim, { letterSpacing: ".2em" })}>CA</span>
              <span style={mono(ca.length > 30 ? 25 : 30, "#fff", { wordBreak: "break-all" })}>{caShown}</span>
            </div>
            <div style={{ ...mono(22, K.dim), marginTop: 22, opacity: prog(f, 545, 565) }}>on Pons · Robinhood Chain</div>
          </AbsoluteFill>
          <BrandBar at={40} style={{ position: "absolute", bottom: 60, left: 0, right: 0, justifyContent: "center" }} />
        </SceneFade>
      </Sequence>
    </NightStage>
  );
};

/* ============ 03 · how it works (15 s) ============ */
export const HowItWorks: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const steps = [
    { n: "01", h: "Open a ~box.", s: "A fresh, sealed Linux sandbox." },
    { n: "02", h: "Run ~anything.", s: "Python, Node, shell. No network." },
    { n: "03", h: "Stop. Pay the ~seconds.", s: "0.0004 USDG per second used." },
    { n: "04", h: "Keep the ~receipt.", s: "Signed by the node. Verify it yourself." },
  ];
  const D = 90;
  return (
    <NightStage terrain horizon={0.88} glow={[540, 420]}>
      {steps.map((st, i) => (
        <Sequence key={i} from={i * D} durationInFrames={D + 8}>
          <SceneFade dur={D + 8}>
            <div style={{ position: "absolute", left: 70, top: 70, display: "flex", gap: 12 }}>
              {steps.map((_, j) => <span key={j} style={{ width: 60, height: 4, borderRadius: 4, background: j <= i ? "#fff" : "rgba(255,255,255,.18)" }} />)}
            </div>
            <div style={{ position: "absolute", left: 70, top: 110, ...mono(24, K.dim, { letterSpacing: ".2em" }) }}>STEP {st.n}</div>
            <AbsoluteFill>
              {i === 0 && <HeroCube t={t} cy={430} s={64} assemble={prog(f, 4, 60)} glow={prog(f, 30, 80)} id="h0" />}
              {i === 1 && <Terminal width={880} size={27} style={{ position: "absolute", left: 100, top: 300 }} lines={[
                { t: "$ python analyze.py", at: 4, type: true }, { t: "rows 18,204 · mean 41.7", c: "#ddd", at: 34 }, { t: "$ node build.js", at: 46, type: true }, { t: "✓ built in 1.9s", c: ok, at: 70 }]} />}
              {i === 2 && <Meter seconds={Math.min(7, (f - 2 * D) / 9)} width={820} max={7} style={{ position: "absolute", left: 130, top: 330 }} />}
              {i === 3 && <div style={{ position: "absolute", left: 290, top: 190, transform: "rotate(-1.5deg)" }}><ReceiptCard width={500} show={prog(f, 3 * D + 4, 3 * D + 50)} stamp={spring({ frame: f - 3 * D - 50, fps, config: { damping: 9 } })} size={19} /></div>}
            </AbsoluteFill>
            <div style={{ position: "absolute", left: 70, right: 70, bottom: 110 }}>
              <Words text={st.h} at={6} size={80} />
              <div style={{ ...mono(26, K.dim), marginTop: 16, opacity: prog(f, i * D + 18, i * D + 32) }}>{st.s}</div>
            </div>
          </SceneFade>
        </Sequence>
      ))}
      <Sequence from={4 * D}><SceneFade dur={90} outF={1}><EndCard at={0} sub="tickbox.cloud/play · try it in your browser" /></SceneFade></Sequence>
    </NightStage>
  );
};

/* ============ 04 · receipt anatomy (12 s, light) ============ */
export const ReceiptAnatomy: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const notes: [string, number][] = [["who ran it", 0], ["how long", 2], ["what it cost", 4], ["unused, refunded", 5], ["signed by the node", 6]];
  return (
    <DayStage horizon={0.8}>
      <div style={{ position: "absolute", left: 70, top: 70 }}>
        <Eyebrow dark={false}>Anatomy of a receipt</Eyebrow>
        <Words text={"Every run ends\nin a ~receipt."} at={6} size={82} color={K.ink} style={{ marginTop: 18 }} />
      </div>
      <div style={{ position: "absolute", left: 70, top: 330, transform: `translateY(${(1 - prog(f, 20, 50)) * 40}px)`, opacity: prog(f, 20, 45) }}>
        <ReceiptCard width={560} show={prog(f, 40, 230)} stamp={spring({ frame: f - 235, fps, config: { damping: 9 } })} size={22} />
      </div>
      {notes.map(([n, row], i) => {
        const p = prog(f, 60 + i * 30, 80 + i * 30);
        return (
          <div key={n} style={{ position: "absolute", left: 650, top: 406 + 48.6 * row, opacity: p, display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ width: 40 * p, height: 2, background: K.ink }} />
            <span style={mono(22, K.ink)}>{n}</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 70, bottom: 70, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center", opacity: prog(f, 260, 290) }}>
        <Pill dark={false} dot={K.ok}>npx tickbox verify  → ✓ valid</Pill>
        <BrandBar dark={false} ticker={false} at={260} />
      </div>
    </DayStage>
  );
};

/* ============ 05 · MCP (12 s) ============ */
export const McpVideo: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const tools = ["tickbox_run", "tickbox_session_open", "tickbox_exec", "tickbox_session_close", "tickbox_account", "tickbox_quote", "tickbox_verify", "tickbox_receipts"];
  return (
    <NightStage terrain horizon={0.84} glow={[540, 600]}>
      <div style={{ position: "absolute", left: 70, top: 70, right: 70 }}>
        <Eyebrow>MCP · Claude · Cursor · any client</Eyebrow>
        <Words text={"Your agent rents\nthe box ~itself."} at={6} size={86} style={{ marginTop: 18 }} />
      </div>
      <Terminal width={940} size={22} title="claude code" style={{ position: "absolute", left: 70, top: 340 }} lines={[
        { t: "$ claude mcp add tickbox -- npx -y tickbox mcp", at: 40, type: true },
        { t: "✓ added tickbox · 8 tools", c: ok, at: 92 }]} />
      <div style={{ position: "absolute", left: 70, top: 540, right: 70, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {tools.map((tl, i) => {
          const p = spring({ frame: f - 110 - i * 7, fps, config: { damping: 14 } });
          return <div key={tl} style={{ transform: `scale(${0.85 + 0.15 * p})`, opacity: clamp(p), padding: "16px 20px", borderRadius: 16, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", ...mono(22, "#fff") }}><span style={{ color: ok }}>●</span> {tl}</div>;
        })}
      </div>
      <div style={{ position: "absolute", left: 70, bottom: 64, right: 70, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ ...mono(22, K.dim), opacity: prog(f, 200, 230) }}>Spend cap per run · receipts for every call</span>
        <BrandBar at={210} ticker={false} />
      </div>
    </NightStage>
  );
};

/* ============ 06 · sealed box / security (12 s) ============ */
export const Sealed: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const layers = ["gVisor user-space kernel", "No network", "Read-only system", "No root · caps dropped", "Wiped on stop"];
  const cx = 540, cy = 410;
  const spots: [number, number][] = [[220, 250], [860, 290], [200, 440], [870, 500], [230, 620]];
  return (
    <NightStage terrain horizon={0.86} glow={[cx, cy]}>
      <svg width={W} height={W} style={{ position: "absolute", inset: 0 }}>
        {layers.map((_, i) => {
          const p = prog(f, 40 + i * 26, 70 + i * 26);
          const r = 170 + i * 46;
          return <ellipse key={i} cx={cx} cy={cy - 10} rx={r * p} ry={r * 0.92 * p} fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray={i % 2 ? "6 8" : "none"} opacity={0.12 + 0.1 * (4 - i) / 4} />;
        })}
      </svg>
      <IsoCube cx={cx} cy={cy} s={50} w={W} h={W} glow={0.85 + 0.15 * Math.sin(t * 2)} id="sc" />
      {layers.map((l, i) => {
        const p = prog(f, 50 + i * 26, 72 + i * 26);
        const [x, y] = spots[i];
        return <div key={l} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * p})`, opacity: p }}><Pill dot={ok} style={{ background: "rgba(10,10,12,.85)", fontSize: 21, whiteSpace: "nowrap" }}>{l}</Pill></div>;
      })}
      <div style={{ position: "absolute", left: 70, top: 70, right: 70 }}>
        <Eyebrow>Security model</Eyebrow>
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 120 }}>
        <Words text={"What runs in the box\n~stays in the box."} at={190} size={74} />
      </div>
      <BrandBar at={230} ticker={false} style={{ position: "absolute", left: 70, bottom: 56 }} />
    </NightStage>
  );
};

/* ============ 07 · per second vs per hour (12 s, light) ============ */
export const PerSecond: React.FC = () => {
  const f = useCurrentFrame();
  const fill = prog(f, 70, 140);
  return (
    <DayStage horizon={0.86}>
      <div style={{ position: "absolute", left: 70, top: 70, right: 70 }}>
        <Eyebrow dark={false}>A 7-second job</Eyebrow>
        <Words text={"Pay for 7 seconds,\nnot a whole ~hour."} at={6} size={84} color={K.ink} style={{ marginTop: 18 }} />
      </div>
      {[{ l: "Billed by the started hour", sec: 3600, used: 7, dark: false }, { l: "Tickbox · billed by the second", sec: 7, used: 7, dark: true }].map((b, i) => {
        const p = prog(f, 60 + i * 60, 140 + i * 60);
        return (
          <div key={b.l} style={{ position: "absolute", left: 70, right: 70, top: 410 + i * 200, opacity: prog(f, 50 + i * 60, 70 + i * 60) }}>
            <div style={{ display: "flex", justifyContent: "space-between", ...mono(24, K.ink) }}><span>{b.l}</span><span style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(b.sec * p).toLocaleString("en-US")} s billed</span></div>
            <div style={{ marginTop: 14, height: 58, borderRadius: 16, background: "#fff", border: "1px solid #e4e4e4", overflow: "hidden", position: "relative" }}>
              <div style={{ position: "absolute", inset: 0, width: `${(i === 0 ? 100 : 0.19) * p}%`, minWidth: i === 1 ? 14 * p : 0, background: i === 0 ? "repeating-linear-gradient(135deg,#d9d9d9 0 10px,#e8e8e8 10px 20px)" : K.ink }} />
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 14, background: K.ink, opacity: i === 0 ? fill : 0 }} />
            </div>
            <div style={{ marginTop: 10, ...mono(20, K.sub) }}>{i === 0 ? "7 s used · 3,593 s idle, still paid" : "7 s used · 7 × 0.0004 = 0.0028 USDG"}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 66, display: "flex", justifyContent: "space-between", alignItems: "center", opacity: prog(f, 230, 260) }}>
        <span style={mono(22, K.sub)}>Unused budget is refunded.</span>
        <BrandBar dark={false} ticker={false} at={230} />
      </div>
    </DayStage>
  );
};

/* ============ 08 · cold start (8 s) ============ */
export const ColdStart: React.FC = () => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const ms = Math.round(643 * prog(f, 20, 80));
  return (
    <NightStage terrain horizon={0.74}>
      <HeroCube t={t} cy={330} s={42} assemble={prog(f, 10, 70)} glow={prog(f, 50, 90)} orbits={0.6} id="cs" />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 560, flexDirection: "column" }}>
        <div style={{ fontFamily: outfit, fontSize: 200, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{ms}<span style={{ fontSize: 80, opacity: 0.45 }}> ms</span></div>
        <div style={{ ...mono(28, "#fff"), marginTop: 18, opacity: prog(f, 85, 105) }}>from request to a ready box (p50)</div>
        <div style={{ ...mono(20, K.dim), marginTop: 12, opacity: prog(f, 100, 120) }}>measured on the public node · Docker + gVisor · 20 runs</div>
      </AbsoluteFill>
      <BrandBar at={150} ticker={false} style={{ position: "absolute", bottom: 56, left: 0, right: 0, justifyContent: "center" }} />
    </NightStage>
  );
};

/* ============ 09 · one line (10 s) ============ */
export const OneLine: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <NightStage terrain horizon={0.8}>
      <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
        <Eyebrow>Try it</Eyebrow>
        <Words text={"One line.\nOne sealed ~box."} at={6} size={96} style={{ marginTop: 18 }} />
      </div>
      <Terminal width={940} size={25} style={{ position: "absolute", left: 70, top: 420 }} lines={[
        { t: "$ npx tickbox run --cloud -- echo hi", at: 40, type: true },
        { t: "✓ session opened   0x52d1…7c31", c: ok, at: 90 },
        { t: "hi", at: 106 },
        { t: "▸ metered     1s  0.0004", c: "#f5c26b", at: 120 },
        { t: "✓ receipt signed", c: ok, at: 132 }]} />
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 64, display: "flex", justifyContent: "space-between", alignItems: "center", opacity: prog(f, 170, 200) }}>
        <Pill dot={ok}>or in your browser: tickbox.cloud/play</Pill>
        <BrandBar at={170} ticker={false} />
      </div>
    </NightStage>
  );
};

/* ============ 10 · DEX paid at 20K MC (10 s) ============ */
export const DexPaid: React.FC<{ mc: string }> = ({ mc }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const r = rng(5);
  const pts = Array.from({ length: 40 }, (_, i) => { const x = i / 39; return [70 + x * 940, 860 - (x * 0.75 + Math.sin(x * 9 + r()) * 0.05 + (r() - 0.5) * 0.06) * 380] as const; });
  const n = Math.max(2, Math.floor(prog(f, 10, 110) * pts.length));
  const path = pts.slice(0, n).map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const pop = spring({ frame: f - 100, fps, config: { damping: 12 } });
  return (
    <NightStage terrain={false} glow={[540, 420]}>
      <svg width={W} height={W} style={{ position: "absolute", inset: 0 }}>
        {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={70} x2={1010} y1={500 + i * 90} y2={500 + i * 90} stroke="rgba(255,255,255,.07)" />)}
        <path d={path} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
        <circle cx={pts[n - 1][0]} cy={pts[n - 1][1]} r={8} fill={ok} />
      </svg>
      <div style={{ position: "absolute", left: 70, top: 70 }}><Eyebrow>$TICK · milestone</Eyebrow></div>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, flexDirection: "column" }}>
        <div style={{ fontFamily: outfit, fontSize: 210, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1, transform: `scale(${0.7 + 0.3 * pop})`, opacity: clamp(pop) }}>{mc}</div>
        <div style={{ ...mono(30, "#fff", { letterSpacing: ".2em" }), opacity: prog(f, 115, 135) }}>MARKET CAP</div>
      </AbsoluteFill>
      <Sequence from={150}>
        <AbsoluteFill style={{ background: `rgba(6,6,7,${0.97 * prog(f, 150, 170)})` }} />
        <EndCard at={6} line={"DEX profile ~live."} sub="Thank you. Back to building: tickbox.cloud" />
      </Sequence>
    </NightStage>
  );
};

/* ============ 11 · dev supply burn (12 s) ============ */
export const Burn: React.FC<{ tx: string; amount: string }> = ({ tx, amount }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const r = rng(9);
  const cx = 540, cy = 470;
  // a block of tokens (grid of dots) that dissolves upward into embers
  const dots: React.ReactNode[] = [];
  const burnAt = 90;
  for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
    const x0 = cx - 210 + i * 16.8, y0 = cy - 210 + j * 16.8;
    const d = r() * 60 + (25 - j) * 2.2; // top rows burn first
    const p = clamp((f - burnAt - d) / 70);
    const vx = (r() - 0.5) * 220, vy = -260 - r() * 420;
    const x = x0 + vx * p, y = y0 + vy * p * p;
    const a = (1 - p) * (p > 0 ? 1 : 0.9);
    const hot = p > 0 && p < 0.6;
    dots.push(<rect key={`${i}-${j}`} x={x} y={y} width={p > 0 ? 4 : 9} height={p > 0 ? 4 : 9} rx={p > 0 ? 2 : 2} fill={hot ? "#ffb15c" : "#fff"} opacity={a * (0.35 + 0.65 * (1 - p))} />);
  }
  const done = prog(f, 230, 260);
  return (
    <NightStage terrain horizon={0.84} glow={[cx, cy]}>
      <div style={{ position: "absolute", left: 70, top: 70 }}><Eyebrow>$TICK · dev supply</Eyebrow></div>
      <svg width={W} height={W} style={{ position: "absolute", inset: 0 }}>
        <defs><radialGradient id="ember"><stop offset="0" stopColor="#ff9a3c" stopOpacity=".55" /><stop offset="1" stopColor="#ff9a3c" stopOpacity="0" /></radialGradient></defs>
        <ellipse cx={cx} cy={cy - 60} rx={360} ry={300} fill="url(#ember)" opacity={prog(f, burnAt, burnAt + 40) * (1 - done)} />
        {dots}
      </svg>
      <div style={{ position: "absolute", left: cx, top: cy, transform: "translate(-50%,-50%)", opacity: 1 - prog(f, burnAt - 20, burnAt + 10), ...mono(30, K.ink, { background: "#fff", padding: "10px 18px", borderRadius: 12 }) }}>{amount} $TICK</div>
      <Sequence from={220}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
          <Words text={"Dev supply: ~burned."} at={4} size={96} align="center" />
          <div style={{ marginTop: 34, opacity: prog(f, 250, 270), borderRadius: 18, border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.06)", padding: "14px 22px", display: "flex", gap: 14, alignItems: "center", maxWidth: 940 }}>
            <span style={mono(18, K.dim, { letterSpacing: ".2em" })}>TX</span>
            <span style={mono(tx.length > 40 ? 19 : 26, "#fff", { wordBreak: "break-all" })}>{tx || "0x…  (burn tx hash goes here)"}</span>
          </div>
          <div style={{ ...mono(22, K.dim), marginTop: 18, opacity: prog(f, 262, 282) }}>check it on the Robinhood Chain explorer</div>
        </AbsoluteFill>
      </Sequence>
      <BrandBar at={280} style={{ position: "absolute", bottom: 56, left: 0, right: 0, justifyContent: "center" }} />
    </NightStage>
  );
};
