"use client";
import Backdrop from "@/components/Backdrop";
import { useEffect, useState } from "react";
import { Copy, LiveDot, useStats } from "@/components/ui";
import { ago, getAnchors, getReceipt, short, API, type Anchor } from "@/lib/api";
import { verifyReceipt } from "@/lib/receipt";
import { SITE } from "@/lib/site";
import type { Receipt } from "@/lib/receipt";
import { CountUp, Split } from "@/components/motion/primitives";

type Row = { session: string; worker: string; seconds: number; paid: string; closed: string; ok: boolean | null };

export function Live() {
  const { stats, error } = useStats(10_000);
  const [rows, setRows] = useState<Row[]>([]);
  const latest = stats?.recent.slice(0, 5).map((r) => r.session).join(",") ?? "";

  useEffect(() => {
    if (!stats) return;
    let on = true;
    const base = stats.recent.slice(0, 5).map((r) => ({ ...r, ok: null as boolean | null }));
    setRows(base);
    const timers: number[] = [];
    // verified one by one, so each ✓ lands in turn
    Promise.all(base.map((r) => getReceipt(r.session).then((rc) => verifyReceipt(rc).ok && rc.session === r.session).catch(() => false)))
      .then((oks) => oks.forEach((ok, i) => timers.push(window.setTimeout(() => on && setRows((rs) => rs.map((x, j) => (j === i ? { ...x, ok } : x))), 500 + i * 260))));
    return () => { on = false; timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest]);

  const [anchor, setAnchor] = useState<Anchor | null>(null);
  useEffect(() => { getAnchors().then((d) => setAnchor(d.anchors[0] ?? null)).catch(() => {}); }, [latest]);

  const counted = !!stats && stats.sessions >= SITE.statsThreshold;
  const [dl, setDl] = useState<"idle" | "busy" | "none">("idle");
  // #18: download a real receipt from the node, every field as the node signed it
  const downloadSample = async () => {
    const id = stats?.recent[0]?.session;
    if (!id) { setDl("none"); return; }
    setDl("busy");
    try {
      const rc: Receipt = await getReceipt(id);
      const blob = new Blob([JSON.stringify(rc, null, 2) + "\n"], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `tickbox-receipt-${id.slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setDl("idle");
    } catch { setDl("none"); }
  };
  const checked = rows.filter((r) => r.ok !== null);
  const valid = rows.filter((r) => r.ok).length;
  const tiles: [string | null, string][] = [
    [stats ? String(stats.sessions) : null, "sessions closed"],
    [stats ? String(stats.seconds) : null, "seconds metered"],
    [stats ? Number(stats.paid).toFixed(4) : null, "USDG paid for compute"],
    [stats ? String(stats.accounts) : null, "accounts (keys)"],
  ];

  return (
    <section id="live" className="shell mt-6 scroll-mt-24">
      <div className="panel px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={3} />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="eyebrow flex items-center gap-2"><LiveDot on={!error && !!stats} /> Live</div>
            <Split lines={["Running in the open."]} className="h-section mt-4" />
            <p data-reveal className="mt-5 max-w-[540px] text-[15px] leading-relaxed text-mute">
              The public node at <span className="font-mono text-ink">{API.replace(/^https?:\/\//, "")}</span>, as it is right now. Every closed session has a signed receipt, and this page checks the newest ones itself.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/play/" className="btn-dark">Start in your browser</a>
            <a href="/scan/" className="btn-light">Open Tickbox Scan</a>
          </div>
        </div>

        {!counted && (
          <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[18px] border border-line bg-card px-5 py-4">
            <LiveDot on={!error && !!stats} /><span className="text-[15px] font-medium">Public node</span>
            <span className="text-[13px] text-mute">Totals appear after {SITE.statsThreshold} closed sessions. The latest receipts are below.</span>
          </div>
        )}
        {counted && <div data-stagger className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(([v, l]) => (
            <div key={l} className="tile lift px-5 py-6">
              <div className="font-mono text-[32px] font-medium tracking-tight tabular-nums">{v === null ? "–" : <CountUp value={v} />}</div>
              <div className="mt-1 text-[13px] text-mute">{l}</div>
            </div>
          ))}
        </div>}

        <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_1fr]">
          <div data-reveal className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Latest receipts, checked by your browser</h3>
              {checked.length > 0 && <span className={`font-mono text-[12px] ${valid === checked.length ? "text-ok" : "text-bad"}`}>{valid}/{checked.length} signatures valid</span>}
            </div>
            <p className="mt-1 text-[13px] text-mute">Fetched from the node and verified on this page with ed25519. Nothing here is our word for it.</p>
            <button type="button" onClick={downloadSample} disabled={dl === "busy" || !stats?.recent.length}
              className="btn-light mt-3 h-11 px-4 text-[13px]">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10" /></svg>
              {dl === "busy" ? "Fetching…" : dl === "none" ? "No receipt available" : "Download sample receipt (.json)"}
            </button>
            {anchor && (
              <a href="/scan/#anchors" className="mt-3 flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1.5 font-mono text-[11.5px] text-mute transition-colors hover:text-ink">
                <span className={`size-1.5 rounded-full ${anchor.status === "on-chain" ? "bg-ok" : "bg-faint"}`} />
                {anchor.status === "on-chain" ? `Anchored on Robinhood Chain · batch #${anchor.n}` : `Sealed batch #${anchor.n} · not on chain yet`} · {anchor.receipts} {anchor.receipts === 1 ? "receipt" : "receipts"}
                <span className="ml-auto">{short(anchor.root, 8, 4)}</span>
              </a>
            )}
            <div className="mt-4 divide-y divide-line">
              {error && !stats && <div className="py-4 text-[13px] text-mute">The node is not answering right now.</div>}
              {!error && !stats && <div className="py-4 text-[13px] text-mute">Loading from the node…</div>}
              {stats && rows.length === 0 && <div className="py-4 text-[13px] text-mute">No closed sessions yet. Be the first: <a className="underline" href="/play/">run something</a>.</div>}
              {rows.map((r, i) => (
                <a key={r.session} href={`/scan/?id=${r.session}`} style={{ animationDelay: `${i * 110}ms` }} className="row-in flex items-center gap-3 rounded-[10px] px-1 py-2.5 font-mono text-[13px] transition-colors hover:bg-soft">
                  <span className={`grid size-6 place-items-center rounded-[8px] text-[12px] transition-colors duration-500 ${r.ok === null ? "bg-soft text-mute" : r.ok ? "bg-ok/12 text-ok" : "bg-bad/10 text-bad"}`}>
                    {r.ok === null ? <span className="size-3 animate-spin rounded-full border-[1.5px] border-mute/40 border-t-mute" /> : <span key="t" className="tick-pop">{r.ok ? "✓" : "✗"}</span>}
                  </span>
                  <span>{short(r.session)}</span>
                  <span className="text-mute">{r.worker}</span>
                  <span className="ml-auto text-mute">{r.seconds}s · {Number(r.paid).toFixed(4)}</span>
                  <span className="hidden w-16 text-right text-faint sm:block">{ago(r.closed)}</span>
                </a>
              ))}
            </div>
          </div>

          <div data-reveal id="mcp" className="lift relative overflow-hidden rounded-[18px] bg-ink p-6 text-white">
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.12),transparent)]" />
            <div className="font-mono text-[11px] tracking-[0.14em] text-white/50 uppercase">New · Agents (MCP)</div>
            <h3 className="mt-3 text-[22px] font-semibold tracking-tight">Your agent rents the box itself.</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-white/70">Tickbox ships an MCP server. Claude, Cursor or any MCP client gets eight tools: run code, keep a session open, move files in and out, check balance and verify receipts, with a spend cap per run.</p>
            <div className="mt-5 rounded-[14px] bg-white/5 p-4 font-mono text-[12.5px]">
              <div className="text-white/40">Claude Code</div>
              <div className="mt-1 break-all">{SITE.mcpCmd}</div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Copy text={SITE.mcpCmd} label="Copy command" className="btn bg-white text-ink hover:bg-white/90" />
              <a href="/docs/#mcp" className="btn border border-white/15 text-white hover:bg-white/10">All 8 tools</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
