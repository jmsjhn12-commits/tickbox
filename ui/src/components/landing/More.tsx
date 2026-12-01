"use client";
import Backdrop from "@/components/Backdrop";
import { useState } from "react";
import { Copy, IconGitHub, LiveDot, useNode, useStats } from "@/components/ui";
import { CountUp, Split } from "@/components/motion/primitives";
import { ClayTile } from "@/components/landing/Sections";
import { SITE, SPEC_FALLBACK } from "@/lib/site";

/* ---------- numbers strip: live node totals + the box's hard limits ---------- */
export function Numbers() {
  const { stats } = useStats(15_000);
  const node = useNode();
  const counted = !!stats && stats.sessions >= SITE.statsThreshold;
  const live: [React.ReactNode, string][] = [
    [stats ? <CountUp value={stats.sessions} format={(n) => String(Math.round(n))} /> : "—", "sessions closed"],
    [stats ? <CountUp value={stats.seconds} format={(n) => String(Math.round(n))} /> : "—", "seconds metered"],
    [stats ? <CountUp value={Number(stats.paid)} format={(n) => n.toFixed(4)} /> : "—", "USDG paid"],
    [stats ? <CountUp value={stats.accounts} format={(n) => String(Math.round(n))} /> : "—", "accounts"],
  ];
  const limits: [string, string][] = [
    [SPEC_FALLBACK.memory, "memory per box"], ["0.5", "CPU core"], ["0", "network routes"], [`${SPEC_FALLBACK.idle} s`, "idle timeout"], ["60 s", "signature window"], ["1 s", "billing unit"],
  ];
  return (
    <div className="shell mt-6">
      <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
        <div data-reveal className="panel relative overflow-hidden p-6 sm:p-8">
          <Backdrop v={1} />
          <div className="dots pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative flex items-center justify-between">
            <span className="eyebrow">Live from the node</span>
            <span className="flex items-center gap-2 font-mono text-[11px] text-mute"><LiveDot on={!!stats} />{node ? node.node.id.slice(0, 10) + "…" : "connecting"}</span>
          </div>
          {!counted && (
            <div className="relative mt-6 rounded-[16px] border border-line bg-card/95 p-5">
              <div className="flex items-center gap-2 text-[15px] font-medium"><LiveDot on={!!stats} />Public node</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mute">Every closed session gets a receipt signed by the node. Totals appear here once {SITE.statsThreshold} sessions have closed; until then, check the receipts themselves.</p>
              <a href="#live" className="mt-3 inline-flex min-h-11 items-center gap-1 text-[13px] font-medium underline-offset-4 hover:underline">See the latest receipts →</a>
            </div>
          )}
          {counted && <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {live.map(([v, l]) => (
              <div key={l} className="rounded-[16px] border border-line bg-card/90 p-4 backdrop-blur">
                <div className="font-mono text-[26px] font-medium tracking-[-0.03em] tabular-nums">{v}</div>
                <div className="mt-1 text-[12px] text-mute">{l}</div>
              </div>
            ))}
          </div>}
        </div>
        <div data-reveal className="panel bg-ink p-6 text-white sm:p-8">
          <Backdrop v={2} dark />
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] tracking-[0.14em] text-white/50 uppercase">Every box, every time</span>
            <span className="font-mono text-[11px] text-white/40">docker · gVisor</span>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-5">
            {limits.map(([v, l]) => (
              <div key={l} className="border-l border-white/15 pl-3">
                <div className="font-mono text-[20px] font-medium tracking-[-0.02em]">{v}</div>
                <div className="mt-0.5 text-[12px] text-white/55">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 font-mono text-[12.5px]">
            <span className="text-white/60">Box ready in</span>
            <span><span className="text-[18px] text-white">{SITE.coldStartP50} ms</span> <span className="text-white/50">(p50)</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- use cases ---------- */
const CASES: { icon: Parameters<typeof ClayTile>[0]["name"]; title: string; body: string; cmd: string }[] = [
  { icon: "terminal", title: "Run what your agent wrote", body: "Let Claude or Cursor execute the code it just generated, without touching your laptop.", cmd: "tickbox_run { code, worker: \"python\" }" },
  { icon: "receipt", title: "Crunch a file, get a file back", body: "Send a CSV in, name the chart or report you want out. Outputs land next to the receipt.", cmd: "files: [data.csv] · outputs: [chart.png]" },
  { icon: "shield", title: "Grade untrusted code", body: "Student submissions, bounty PoCs or plugin code run sealed: no network, no root, wiped on stop.", cmd: "tickbox run --cloud -- pytest -q" },
  { icon: "key", title: "Give each bot its own wallet", body: "An agent key with a 1 USDG limit and a 24 h expiry. Revoke it and its box stops on the spot.", cmd: "tickbox keys create --budget 1 --expires 24h" },
  { icon: "box", title: "CI checks with a paper trail", body: "Each run closes with a signed receipt you can attach to the PR and verify later.", cmd: "tickbox verify ./receipt.json" },
  { icon: "coin", title: "Metered tools you resell", body: "Build a paid tool on top: hold a budget per user, charge the seconds, refund the rest.", cmd: "box.stop() → paid + refund = budget" },
];
export function UseCases() {
  return (
    <section id="usecases" className="shell mt-6 scroll-mt-24">
      <div className="panel px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={4} />
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="eyebrow">Use cases</div>
            <Split lines={["What people put", "in the box."]} className="h-section mt-4" />
          </div>
          <p className="max-w-[360px] text-[15px] leading-relaxed text-mute">Anything that should run somewhere else, stop when it's done and leave proof of what it cost.</p>
        </div>
        <div data-stagger className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CASES.map((c, i) => (
            <div key={c.title} className="lift group card flex min-w-0 flex-col p-6">
              <div className="flex items-start justify-between">
                <ClayTile name={c.icon} size={46} dark={i === 0} />
                <span className="font-mono text-[11px] text-faint">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em]">{c.title}</h3>
              <p className="mt-2 flex-1 text-[14px] leading-relaxed text-mute">{c.body}</p>
              <div className="mt-5 truncate rounded-[12px] bg-soft px-3 py-2.5 font-mono text-[12px] text-ink/80 transition-colors group-hover:bg-ink group-hover:text-white">{c.cmd}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- comparison ---------- */
const ROWS: [string, string, string, string][] = [
  ["Billing unit", "1 second", "1 minute or more", "1 month"],
  ["Sign-up", "None, your key is the account", "Email, card, dashboard", "Provider account + card"],
  ["Unused time", "Refunded the moment you stop", "Rounded up", "Paid either way"],
  ["Network", "Off by default", "Usually open", "Open"],
  ["Proof of usage", "Signed receipt, verifiable by anyone", "Invoice", "None"],
  ["Per-agent limits", "Budget, expiry, workers per key", "Org-wide API keys", "Shared SSH keys"],
  ["Pay with", "USDG on Robinhood Chain", "Card", "Card"],
  ["Code", "MIT, run your own node", "Closed", "Yours to maintain"],
];
export function Compare() {
  return (
    <section id="compare" className="shell mt-6 scroll-mt-24">
      <div className="panel px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={5} quiet />
        <div className="text-center">
          <div className="eyebrow">Compare</div>
          <Split lines={["Why not just", "spin up a VM?"]} className="h-section mt-4" />
        </div>
        <div data-reveal className="mx-auto mt-12 hidden max-w-[1040px] overflow-x-auto sm:block">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[14px]">
            <thead>
              <tr className="text-[12px] text-mute">
                <th className="w-[22%] pb-4 font-normal" />
                <th className="rounded-t-[18px] bg-[#0a0a0a] px-5 pt-5 pb-4 text-[15px] font-semibold text-white">Tickbox</th>
                <th className="px-5 pb-4 font-medium">Typical cloud sandbox</th>
                <th className="px-5 pb-4 font-medium">Your own VM</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([k, a, b, c], i) => (
                <tr key={k} className="group">
                  <td className="border-t border-line py-3.5 pr-4 text-mute">{k}</td>
                  <td className={`bg-[#0a0a0a] px-5 py-3.5 font-medium text-white ${i === ROWS.length - 1 ? "rounded-b-[18px]" : ""}`}>
                    <span className="flex items-center gap-2"><span className="grid size-4 shrink-0 place-items-center rounded-full bg-white/15 text-[9px]">✓</span>{a}</span>
                  </td>
                  <td className="border-t border-line px-5 py-3.5 text-mute group-hover:text-ink">{b}</td>
                  <td className="border-t border-line px-5 py-3.5 text-mute group-hover:text-ink">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* phones: one card per row instead of a wide table */}
        <div data-stagger className="mt-10 grid gap-3 sm:hidden">
          {ROWS.map(([k, a, b, c]) => (
            <div key={k} className="overflow-hidden rounded-[18px] border border-line bg-card">
              <div className="px-4 pt-3 text-[12px] font-medium text-mute uppercase">{k}</div>
              <div className="m-2 rounded-[12px] bg-[#0a0a0a] px-3 py-2.5 text-[14px] font-medium text-white">✓ Tickbox: {a}</div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-4 pb-3 text-[13px]">
                <dt className="text-mute">Cloud sandbox</dt><dd className="text-ink">{b}</dd>
                <dt className="text-mute">Own VM</dt><dd className="text-ink">{c}</dd>
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */
const FAQ: [string, string][] = [
  ["What is Tickbox?", "A sealed Linux box you rent by the second. Your agent opens a session, runs commands in Python, Node or sh, and closes it. You pay for the seconds it was open and get a signed receipt."],
  ["Do I need an account?", "No. The first time you run tickbox it makes an ed25519 key on your machine. That key is your account; there is no email or password."],
  ["How do I pay?", "Deposit USDG to the Tickbox vault on Robinhood Chain and the node credits your key after 3 confirmations. New keys get a small free trial so you can try it first."],
  ["What happens to unused budget?", "Each session holds a budget up front. When it stops, the node keeps only the seconds used (0.0004 USDG each) and returns the rest to your balance at once."],
  ["Can the box reach the internet?", "No. Boxes have no network, a read-only system, no root and a private /work folder that is wiped when the session ends."],
  ["How long can a session run?", "Until its budget runs out or it sits idle for 120 seconds. The maximum budget is 2 USDG, which is about 83 minutes of compute."],
  ["What does a receipt prove?", "Who paid, which node ran it, how many seconds, and the paid and refunded amounts, all signed by the node. Receipts are hashed into a Merkle root that is written to Robinhood Chain."],
  ["How do I connect my agent?", "Add the MCP server: claude mcp add tickbox -- npx -y tickbox mcp. Cursor and Claude Desktop config comes from npx tickbox mcp setup."],
  ["Can I run my own node?", "Yes. The engine, contracts and website are MIT licensed on GitHub, with an install script for a Linux server."],
  ["What is $TICK?", "The community token of the Tickbox project, launched on Pons. $TICK is a community token, not an investment product, and gives no access, discount or priority on compute. Compute is always paid in USDG."],
];
export function Faq() {
  const [open, setOpen] = useState(0);
  const half = Math.ceil(FAQ.length / 2);
  const col = (items: [string, string][], offset: number) => (
    <div className="space-y-3">
      {items.map(([q, a], j) => {
        const i = j + offset, on = open === i;
        return (
          <div key={q} className={`rounded-[18px] border transition-colors duration-300 ${on ? "border-ink/15 bg-card shadow-soft" : "border-line bg-card/60 hover:bg-card"}`}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex min-h-11 w-full items-center gap-4 rounded-[18px] px-5 py-4 text-left">
              <span className="font-mono text-[11px] text-faint">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 text-[15px] font-medium">{q}</span>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full transition-all duration-300 ${on ? "rotate-45 bg-ink text-white" : "bg-soft text-ink"}`}>
                <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
              </span>
            </button>
            <div className={`grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(.2,.8,.2,1)] ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden"><p className="px-5 pb-5 pl-[52px] text-[14px] leading-relaxed text-mute">{a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
  return (
    <section id="faq" className="shell mt-6 scroll-mt-24">
      <div className="panel grid grid-cols-[minmax(0,1fr)] gap-10 px-5 py-14 sm:px-12 sm:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
        <Backdrop v={1} quiet />
        <div>
          <div className="eyebrow">FAQ</div>
          <Split lines={["Questions,", "answered."]} className="h-section mt-4" />
          <p className="mt-5 max-w-[280px] text-[15px] leading-relaxed text-mute">Still stuck? Read the docs or open an issue on GitHub.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href="/docs/" className="btn-dark">Read the docs</a>
            <a href={SITE.github} className="btn-light"><IconGitHub className="size-4" />GitHub</a>
          </div>
          <div className="mt-8 rounded-[20px] bg-[#0a0a0a] p-5 text-white shadow-lift">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.14em] text-white/55 uppercase">Try it now</span>
              <span className="font-mono text-[11px] text-white/45">Node 18+</span>
            </div>
            <code className="mt-3 block rounded-[12px] bg-white/[0.06] px-4 py-3.5 font-mono text-[14px] break-all text-white">{SITE.tryCmd}</code>
            <p className="mt-3 text-[12.5px] leading-relaxed text-white/60">Runs <span className="font-mono">echo hi</span> in a sealed box on the free trial and prints a signed receipt.</p>
            <Copy text={SITE.tryCmd} label="Copy command" className="btn mt-4 h-11 w-full bg-white text-ink hover:bg-white/90" />
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">{col(FAQ.slice(0, half), 0)}{col(FAQ.slice(half), half)}</div>
      </div>
    </section>
  );
}
