import React from "react";
import { AbsoluteFill } from "remotion";
import { CubeMark } from "../Logo";
import { K, NightStage, DayStage, IsoCube, Orbit, Words, Eyebrow, BrandBar, Terminal, Meter, ReceiptCard, Pill, mono, outfit } from "./kit";

// Stills render frame 0; every animation starts long before it, so everything is fully in.
const A = -400;
const W = 1080;
const ok = K.okD;

const Cube: React.FC<{ cx?: number; cy?: number; s?: number; id: string; orbits?: boolean }> = ({ cx = 540, cy = 430, s = 66, id, orbits = true }) => (
  <>
    <IsoCube cx={cx} cy={cy} s={s} w={W} h={W} id={id} />
    {orbits && <svg width={W} height={W} style={{ position: "absolute", inset: 0 }}>
      <Orbit cx={cx} cy={cy - 14} rx={s * 4.3} ry={s * 1.45} rot={-18} beads={[0.35, 3.7]} />
      <Orbit cx={cx} cy={cy - 14} rx={s * 3.7} ry={s * 1.1} rot={32} beads={[2.2, 5.2]} />
    </svg>}
  </>
);
const Foot: React.FC<{ dark?: boolean; left?: React.ReactNode; ticker?: boolean }> = ({ dark = true, left, ticker = true }) => (
  <div style={{ position: "absolute", left: 70, right: 70, bottom: 60, display: "flex", justifyContent: left ? "space-between" : "center", alignItems: "center" }}>
    {left}<BrandBar dark={dark} at={A} ticker={ticker} />
  </div>
);

/* ---------- prelaunch ---------- */
export const PreTicking: React.FC = () => (
  <NightStage still horizon={0.7}>
    <Cube id="p1" cy={400} />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 720 }}><Words text={"Something is ~ticking."} at={A} size={88} align="center" /></AbsoluteFill>
    <Foot />
  </NightStage>
);

export const PreProblem: React.FC = () => (
  <NightStage still horizon={0.86}>
    <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
      <Eyebrow at={A}>The problem</Eyebrow>
      <Words text={"Your agent writes code.\nWhere does it ~run?"} at={A} size={82} style={{ marginTop: 20 }} />
    </div>
    <div style={{ position: "absolute", left: 70, top: 760, right: 70, ...mono(26, K.dim), lineHeight: 1.5 }}>Tickbox gives it a sealed Linux box,<br />rented one second at a time.</div>
    <Terminal width={940} size={24} style={{ position: "absolute", left: 70, top: 400 }} lines={[
      { t: "agent> I wrote analyze.py. Running it now…", c: "#fff", at: A },
      { t: "  on your laptop?        your keys, your files", c: "#ff8f7a", at: A },
      { t: "  on a server all day?   paid for idle hours", c: "#ff8f7a", at: A },
      { t: "  in a sealed box?       ✓ by the second", c: ok, at: A }]} />
    <Foot ticker={false} />
  </NightStage>
);

export const PrePerSecond: React.FC = () => (
  <DayStage still horizon={0.86}>
    <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
      <Eyebrow dark={false} at={A}>Pricing</Eyebrow>
      <Words text={"Pay for seconds,\nnot ~hours."} at={A} size={96} color={K.ink} style={{ marginTop: 20 }} />
    </div>
    <Meter seconds={7} width={940} max={10} dark={false} style={{ position: "absolute", left: 70, top: 470, boxShadow: "0 30px 60px -30px rgba(0,0,0,.3)" }} />
    <div style={{ position: "absolute", left: 70, top: 700, ...mono(24, K.sub) }}>0.0004 USDG per second · unused budget refunded</div>
    <Foot dark={false} ticker={false} />
  </DayStage>
);

export const PreReceipt: React.FC = () => (
  <DayStage still horizon={0.88}>
    <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
      <Eyebrow dark={false} at={A}>Proof</Eyebrow>
      <Words text={"Every run ends\nin a ~receipt."} at={A} size={92} color={K.ink} style={{ marginTop: 20 }} />
    </div>
    <div style={{ position: "absolute", left: 250, top: 390, transform: "rotate(-1.2deg)" }}><ReceiptCard width={580} size={22} /></div>
    <Foot dark={false} ticker={false} />
  </DayStage>
);

/* ---------- launch ---------- */
export const LaunchCA: React.FC<{ ca: string }> = ({ ca }) => (
  <NightStage still horizon={0.78}>
    <Cube id="lca" cy={300} s={50} />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 520, flexDirection: "column" }}>
      <Words text={"$TICK is ~live."} at={A} size={110} align="center" />
      <div style={{ marginTop: 34, borderRadius: 22, border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.06)", padding: "18px 26px", display: "flex", gap: 18, alignItems: "center", maxWidth: 960 }}>
        <span style={mono(20, K.dim, { letterSpacing: ".2em" })}>CA</span>
        <span style={mono(ca.length > 30 ? 25 : 30, "#fff", { wordBreak: "break-all" })}>{ca || "0x…  (CA goes here)"}</span>
      </div>
      <div style={{ ...mono(22, K.dim), marginTop: 22 }}>on Pons · Robinhood Chain</div>
    </AbsoluteFill>
    <Foot />
  </NightStage>
);

/* ---------- afterlaunch ---------- */
export const AfterHow: React.FC = () => {
  const steps = [["01", "Open", "a fresh sealed box"], ["02", "Run", "Python, Node, shell"], ["03", "Stop", "pay seconds used"], ["04", "Receipt", "signed, verifiable"]];
  return (
    <DayStage still horizon={0.9}>
      <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
        <Eyebrow dark={false} at={A}>How it works</Eyebrow>
        <Words text={"Four steps.\nNo ~servers."} at={A} size={96} color={K.ink} style={{ marginTop: 20 }} />
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 440, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {steps.map(([n, h, s], i) => (
          <div key={n} style={{ borderRadius: 24, padding: "26px 28px", background: i === 3 ? K.ink : "#fff", color: i === 3 ? "#fff" : K.ink, border: "1px solid #e4e4e4", boxShadow: "0 24px 50px -30px rgba(0,0,0,.35)" }}>
            <div style={mono(20, i === 3 ? K.dim : K.sub, { letterSpacing: ".18em" })}>{n}</div>
            <div style={{ fontFamily: outfit, fontSize: 52, fontWeight: 500, letterSpacing: "-0.03em", marginTop: 12 }}>{h}</div>
            <div style={{ ...mono(21, i === 3 ? K.dim : K.sub), marginTop: 8 }}>{s}</div>
          </div>
        ))}
      </div>
      <Foot dark={false} ticker={false} />
    </DayStage>
  );
};

export const AfterSpec: React.FC = () => {
  const rows: [string, string][] = [["Price", "0.0004 USDG / s"], ["Memory", "150 MB"], ["CPU", "0.5 core"], ["Processes", "64"], ["Network", "none"], ["Idle close", "120 s"], ["Max per session", "2 USDG (~83 min)"], ["Box ready (p50)", "643 ms"]];
  return (
    <NightStage still horizon={0.92}>
      <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
        <Eyebrow at={A}>Spec sheet · public node</Eyebrow>
        <Words text={"What you ~get."} at={A} size={96} style={{ marginTop: 20 }} />
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 330, borderRadius: 26, border: "1px solid rgba(255,255,255,.12)", background: "rgba(255,255,255,.04)", padding: "10px 30px" }}>
        {rows.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "18px 0", borderBottom: i < rows.length - 1 ? "1px dashed rgba(255,255,255,.14)" : "none", ...mono(27, "#fff") }}>
            <span style={{ color: K.dim }}>{k}</span><span>{v}</span>
          </div>
        ))}
      </div>
      <Foot ticker={false} />
    </NightStage>
  );
};

export const AfterMcp: React.FC = () => {
  const tools = ["tickbox_run", "tickbox_session_open", "tickbox_exec", "tickbox_session_close", "tickbox_account", "tickbox_quote", "tickbox_verify", "tickbox_receipts"];
  return (
    <NightStage still horizon={0.92}>
      <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
        <Eyebrow at={A}>MCP server · 8 tools</Eyebrow>
        <Words text={"Your agent rents\nthe box ~itself."} at={A} size={88} style={{ marginTop: 20 }} />
      </div>
      <Terminal width={940} size={22} title="claude code" style={{ position: "absolute", left: 70, top: 360 }} lines={[{ t: "$ claude mcp add tickbox -- npx -y tickbox mcp", at: A }, { t: "✓ added tickbox · 8 tools", c: ok, at: A }]} />
      <div style={{ position: "absolute", left: 70, top: 560, right: 70, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {tools.map((tl) => <div key={tl} style={{ padding: "16px 20px", borderRadius: 16, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", ...mono(22, "#fff") }}><span style={{ color: ok }}>●</span> {tl}</div>)}
      </div>
      <Foot ticker={false} />
    </NightStage>
  );
};

export const AfterSecurity: React.FC = () => {
  const items = ["gVisor user-space kernel", "No network in or out", "Read-only system", "No root · all caps dropped", "Wiped when it stops"];
  return (
    <NightStage still horizon={0.9}>
      <Cube id="sec" cx={800} cy={330} s={44} orbits={false} />
      <div style={{ position: "absolute", left: 70, top: 80, width: 560 }}>
        <Eyebrow at={A}>Security model</Eyebrow>
        <Words text={"Sealed by ~default."} at={A} size={92} style={{ marginTop: 20 }} />
      </div>
      <div style={{ position: "absolute", left: 70, top: 560, display: "flex", flexDirection: "column", gap: 14 }}>
        {items.map((l) => <Pill key={l} dot={ok} style={{ fontSize: 24, alignSelf: "flex-start" }}>{l}</Pill>)}
      </div>
      <Foot ticker={false} />
    </NightStage>
  );
};

export const AfterColdStart: React.FC = () => (
  <NightStage still horizon={0.72}>
    <Cube id="cst" cy={300} s={40} />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 540, flexDirection: "column" }}>
      <div style={{ fontFamily: outfit, fontSize: 210, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1 }}>643<span style={{ fontSize: 84, opacity: 0.45 }}> ms</span></div>
      <div style={{ ...mono(28, "#fff"), marginTop: 18 }}>from request to a ready box (p50)</div>
      <div style={{ ...mono(20, K.dim), marginTop: 12 }}>measured on the public node · Docker + gVisor · 20 runs</div>
    </AbsoluteFill>
    <Foot ticker={false} />
  </NightStage>
);

export const AfterPrice: React.FC = () => {
  const ex: [string, string][] = [["10 seconds", "0.004 USDG"], ["1 minute", "0.024 USDG"], ["10 minutes", "0.24 USDG"], ["~83 minutes (max)", "2 USDG"]];
  return (
    <DayStage still horizon={0.92}>
      <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
        <Eyebrow dark={false} at={A}>One price</Eyebrow>
        <div style={{ fontFamily: outfit, fontSize: 170, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1, marginTop: 26 }}>0.0004</div>
        <div style={{ ...mono(30, K.sub), marginTop: 10 }}>USDG per second</div>
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 470, borderRadius: 26, background: "#fff", border: "1px solid #e4e4e4", padding: "8px 30px", boxShadow: "0 30px 60px -36px rgba(0,0,0,.35)" }}>
        {ex.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "20px 0", borderBottom: i < ex.length - 1 ? "1px dashed #e4e4e4" : "none", ...mono(28, K.ink) }}><span style={{ color: K.sub }}>{k}</span><span>{v}</span></div>
        ))}
      </div>
      <Foot dark={false} ticker={false} left={<span style={mono(22, K.sub)}>unused budget refunded</span>} />
    </DayStage>
  );
};

export const AfterQuote: React.FC = () => (
  <NightStage still horizon={0.66}>
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 80px" }}>
      <CubeMark size={86} tone="dark" id="q" />
      <Words text={"Agents don't need\nservers. They need\n~seconds."} at={A} size={104} style={{ marginTop: 40 }} lh={1.04} />
    </AbsoluteFill>
    <Foot />
  </NightStage>
);

export const AfterVerify: React.FC = () => (
  <NightStage still horizon={0.9}>
    <div style={{ position: "absolute", left: 70, top: 80, right: 70 }}>
      <Eyebrow at={A}>Don't trust. Verify.</Eyebrow>
      <Words text={"Check any receipt\n~yourself."} at={A} size={92} style={{ marginTop: 20 }} />
    </div>
    <Terminal width={940} size={22} style={{ position: "absolute", left: 70, top: 400 }} lines={[
      { t: "$ npx tickbox verify ~/.tickbox/receipts/0x08d1….json", at: A },
      { t: "✓ valid · session 0x08d1…0932 · 7s · paid 0.002800", c: ok, at: A },
      { t: "  signed by node 0xe8e3…14a4", c: "rgba(255,255,255,.5)", at: A }]} />
    <div style={{ position: "absolute", left: 70, top: 680, ...mono(24, K.dim) }}>or paste it into tickbox.cloud/scan</div>
    <Foot ticker={false} />
  </NightStage>
);

/* ---------- milestone + burn ---------- */
export const DexStill: React.FC<{ mc: string }> = ({ mc }) => (
  <NightStage still horizon={0.78}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 80 }}>
      <Eyebrow at={A}>$TICK · milestone</Eyebrow>
      <div style={{ fontFamily: outfit, fontSize: 230, fontWeight: 500, letterSpacing: "-0.05em", lineHeight: 1, marginTop: 20 }}>{mc}</div>
      <div style={{ ...mono(30, "#fff", { letterSpacing: ".2em" }), marginTop: 8 }}>MARKET CAP</div>
      <div style={{ marginTop: 40 }}><Pill dot={ok}>DEX profile live</Pill></div>
    </AbsoluteFill>
    <Foot />
  </NightStage>
);

export const BurnStill: React.FC<{ tx: string }> = ({ tx }) => (
  <NightStage still horizon={0.8} glow={[540, 420]}>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", paddingBottom: 60 }}>
      <Eyebrow at={A}>$TICK · dev supply</Eyebrow>
      <Words text={"Dev supply: ~burned."} at={A} size={100} align="center" style={{ marginTop: 22 }} />
      <div style={{ marginTop: 36, borderRadius: 18, border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.06)", padding: "14px 22px", display: "flex", gap: 14, alignItems: "center", maxWidth: 940 }}>
        <span style={mono(18, K.dim, { letterSpacing: ".2em" })}>TX</span>
        <span style={mono(tx.length > 40 ? 19 : 26, "#fff", { wordBreak: "break-all" })}>{tx || "0x…  (burn tx hash goes here)"}</span>
      </div>
    </AbsoluteFill>
    <Foot />
  </NightStage>
);
