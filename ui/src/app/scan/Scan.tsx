"use client";
import { useEffect, useRef, useState } from "react";
import { LiveDot, useNode, useStats, Copy } from "@/components/ui";
import { ago, getAnchors, getProof, getReceipt, sessionFrom, short, API, type Anchor, type NodeInfo } from "@/lib/api";
import { rootFromProof, verifyReceipt, type Receipt, type Verdict } from "@/lib/receipt";
import { anchoredRoot, CHAIN } from "@/lib/chain";

type AnchorState = { state: "loading" | "ok" | "pending" | "bad"; title: string; detail: string; anchor?: Anchor; root?: string; explorer?: string };

/** Fourth check: the receipt is in a batch whose Merkle root the node published on Robinhood Chain. */
function useAnchorCheck(r: Receipt | null, node: NodeInfo | null): AnchorState {
  const [s, setS] = useState<AnchorState>({ state: "loading", title: "Anchored on Robinhood Chain", detail: "Fetching the Merkle proof…" });
  useEffect(() => {
    if (!r) return;
    let on = true;
    const title = "Anchored on Robinhood Chain";
    const every = node?.anchor?.everySeconds ?? 60;
    const explorer = (node?.anchor?.explorer || CHAIN.explorer).replace(/\/$/, "");
    (async () => {
      const p = await getProof(r.session);
      if (!on) return;
      if (p.status === "unanchored") { setS({ state: "pending", title, detail: `Not in a batch yet. The next batch is sealed in ≤ ${Math.max(1, Math.ceil(every / 60))} min.` }); return; }
      const root = rootFromProof(r, p.proof);
      if (root !== p.anchor.root.toLowerCase()) { setS({ state: "bad", title, detail: "The proof does not lead to the batch root: this receipt is not the one that was anchored.", anchor: p.anchor, root }); return; }
      const contract = p.contract || node?.anchor?.contract;
      if (p.anchor.status !== "on-chain" || !contract) {
        setS({ state: "pending", title, detail: `In batch #${p.anchor.n} (root recomputed in your browser), waiting for publish on chain.`, anchor: p.anchor, root, explorer });
        return;
      }
      setS({ state: "loading", title, detail: `Root matches batch #${p.anchor.n}. Reading the contract…`, anchor: p.anchor, root, explorer });
      try {
        const onchain = await anchoredRoot(node?.anchor?.rpc || CHAIN.rpc, contract, p.anchor.n);
        if (!on) return;
        setS(onchain === root
          ? { state: "ok", title, detail: `Batch #${p.anchor.n} root matches roots(${p.anchor.n}) on contract ${short(contract)}.`, anchor: p.anchor, root, explorer }
          : { state: "bad", title, detail: `roots(${p.anchor.n}) on chain is ${short(onchain, 10, 6)}, not the recomputed root.`, anchor: p.anchor, root, explorer });
      } catch (e) {
        if (on) setS({ state: "pending", title, detail: `Root matches batch #${p.anchor.n}; the chain RPC could not be read (${(e as Error).message}).`, anchor: p.anchor, root, explorer });
      }
    })().catch((e) => on && setS({ state: "pending", title, detail: `Proof unavailable: ${(e as Error).message}` }));
    return () => { on = false; };
  }, [r, node]);
  return s;
}

function AnchorsTable() {
  const [data, setData] = useState<{ contract: string | null; anchors: Anchor[] } | null>(null);
  const node = useNode();
  useEffect(() => {
    let on = true;
    const load = () => getAnchors().then((d) => on && setData(d)).catch(() => {});
    load(); const t = setInterval(load, 15_000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const explorer = (node?.anchor?.explorer || CHAIN.explorer).replace(/\/$/, "");
  const every = node?.anchor?.everySeconds ?? 60;
  return (
    <div id="anchors" className="panel mt-4 scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-5 sm:px-6">
        <div>
          <h2 className="text-[16px] font-semibold">Anchors</h2>
          <p className="mt-1 text-[13px] text-mute">Every {every >= 60 ? `${Math.round(every / 60)} min` : `${every} s`} the node seals new receipts into one Merkle root and publishes it on Robinhood Chain.</p>
        </div>
        <span className="font-mono text-[11px] text-mute">{data?.contract ? <a className="hover:text-ink" href={`${explorer}/address/${data.contract}`}>contract {short(data.contract)}</a> : "contract not deployed yet"}</span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-[13px]">
          <thead className="bg-soft text-[12px] text-mute"><tr><th className="px-6 py-2.5 font-medium">Batch</th><th className="px-3 font-medium">Sealed</th><th className="px-3 text-right font-medium">Receipts</th><th className="px-3 font-medium">Root</th><th className="px-3 font-medium">Status</th><th className="px-6 font-medium">Tx</th></tr></thead>
          <tbody className="divide-y divide-line">
            {!data && <tr><td colSpan={6} className="px-6 py-6 text-mute">Loading…</td></tr>}
            {data?.anchors.length === 0 && <tr><td colSpan={6} className="px-6 py-6 text-mute">No batches yet.</td></tr>}
            {data?.anchors.map((a) => (
              <tr key={a.n} className="row-in">
                <td className="px-6 py-3 font-mono">#{a.n}</td>
                <td className="px-3 text-mute">{ago(a.created)}</td>
                <td className="px-3 text-right font-mono">{a.receipts}</td>
                <td className="px-3 font-mono">{short(a.root, 10, 6)}</td>
                <td className="px-3"><span className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${a.status === "on-chain" ? "bg-ok/12 text-ok" : "bg-soft text-mute"}`}>{a.status}</span></td>
                <td className="px-6 font-mono">{a.tx ? <a className="hover:underline" href={a.url || `${explorer}/tx/${a.tx}`}>{short(a.tx)}</a> : <span className="text-faint">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Detail({ id, onClose }: { id: string; onClose: () => void }) {
  const node = useNode();
  const [r, setR] = useState<Receipt | null>(null);
  const [v, setV] = useState<Verdict | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    setR(null); setV(null); setErr(null);
    getReceipt(id).then((x) => { if (on) { setR(x); setV(verifyReceipt(x)); } }).catch((e) => on && setErr(e.message));
    return () => { on = false; };
  }, [id]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (r || err) box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [r, err]);
  const rows: [string, string][] = r ? [
    ["session", r.session], ["account", String(r.account ?? "–")], ["worker", `${r.worker}${r.image ? ` (${r.image})` : ""}`],
    ["opened", String(r.opened ?? "–")], ["closed", String(r.closed ?? "–")], ["seconds", String(r.seconds)], ["rate", r.rate],
    ["budget", r.budget], ["paid", r.paid], ["refund", r.refund], ["status", r.status], ["settlement", r.settlement],
    ...(r.key ? [["agent key", String(r.key)] as [string, string]] : []),
    ["output", String(r.output)], ["node", r.node.id], ["signature", r.sig],
  ] : [];
  const a = useAnchorCheck(r, node);
  return (
    <div ref={box} className="panel mt-4 scroll-mt-24 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow">Receipt</div>
          <h2 className="mt-1 font-mono text-[18px] break-all">{short(id, 12, 8)}</h2>
        </div>
        <div className="flex gap-2">
          {r && <Copy text={JSON.stringify(r, null, 2)} label="Copy JSON" className="btn-light h-9 px-4 text-[13px]" />}
          <a href={`${API}/v1/receipts/${id}`} className="btn-light h-9 px-4 text-[13px]">Raw</a>
          <button type="button" onClick={onClose} className="btn-dark h-9 px-4 text-[13px]">Close</button>
        </div>
      </div>
      {err && <p className="mt-4 text-[14px] text-bad">{err}</p>}
      {!r && !err && <p className="mt-4 text-[14px] text-mute">Fetching from the node…</p>}
      {r && v && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <dl className="divide-y divide-line overflow-hidden rounded-[16px] border border-line">
            {rows.map(([k, val]) => (
              <div key={k} className="grid grid-cols-[96px_1fr] gap-3 px-4 py-2.5 text-[13px]"><dt className="text-mute">{k}</dt><dd className="font-mono break-all">{val}</dd></div>
            ))}
            {r.execs && r.execs.length > 0 && (
              <div className="grid grid-cols-[96px_1fr] gap-3 px-4 py-2.5 text-[13px]"><dt className="text-mute">commands</dt>
                <dd className="space-y-1 font-mono">{r.execs.map((e, i) => <div key={i} className="break-all"><span className="text-mute">exit {e.code ?? e.signal}</span> · {e.cmd.length > 120 ? e.cmd.slice(0, 120) + "…" : e.cmd}</div>)}</dd></div>
            )}
          </dl>
          <div>
            <div className={`rounded-[16px] p-5 ${v.ok ? "bg-ok/10" : "bg-bad/10"}`}>
              <div className={`text-[20px] font-semibold ${v.ok ? "text-ok" : "text-bad"}`}>{v.ok ? "✓ Valid receipt" : "✗ Does not verify"}</div>
              <p className="mt-1 text-[13px] text-mute">Checked just now, in this browser.</p>
            </div>
            <h3 className="mt-6 text-[15px] font-semibold">What a receipt proves</h3>
            <ul className="mt-3 space-y-3">
              {v.checks.map((c) => (
                <li key={c.name} className="flex gap-3">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-[9px] text-[13px] ${c.ok ? "bg-ok/10 text-ok" : "bg-bad/10 text-bad"}`}>{c.ok ? "✓" : "✗"}</span>
                  <div><div className="text-[14px] font-medium">{c.name}</div><div className="text-[13px] text-mute">{c.detail}</div></div>
                </li>
              ))}
              <li className="row-in flex gap-3">
                <span className={`grid size-7 shrink-0 place-items-center rounded-[9px] text-[13px] ${a.state === "ok" ? "bg-ok/10 text-ok" : a.state === "bad" ? "bg-bad/10 text-bad" : "bg-soft text-mute"}`}>
                  {a.state === "ok" ? "✓" : a.state === "bad" ? "✗" : a.state === "loading" ? <span className="size-3 animate-spin rounded-full border-[1.5px] border-mute/40 border-t-mute" /> : "◷"}
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-medium">{a.title}{a.state === "pending" && <span className="ml-2 rounded-full bg-soft px-2 py-0.5 font-mono text-[10px] text-mute">pending</span>}</div>
                  <div className="text-[13px] text-mute">{a.detail}</div>
                  {a.anchor && (
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-mute">
                      <span>batch #{a.anchor.n} · {a.anchor.receipts} receipts</span>
                      {a.root && <span>root {short(a.root, 10, 6)}</span>}
                      {a.anchor.tx && <a className="text-ink hover:underline" href={a.anchor.url || `${a.explorer}/tx/${a.anchor.tx}`}>tx {short(a.anchor.tx)} ↗</a>}
                    </div>
                  )}
                </div>
              </li>
            </ul>
            <p className="mt-5 text-[12px] leading-relaxed text-mute">Offline: save the JSON and run <span className="font-mono text-ink">npx tickbox verify receipt.json</span> (add <span className="font-mono text-ink">--offline</span> to skip the anchor check).</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Scan() {
  const { stats, error, at } = useStats(10_000);
  const node = useNode();
  const [input, setInput] = useState("");
  const [id, setId] = useState<string | null>(null);
  const [bad, setBad] = useState(false);

  useEffect(() => {
    const read = () => setId(sessionFrom(new URLSearchParams(location.search).get("id") ?? ""));
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const show = (sid: string | null) => {
    setId(sid);
    history.pushState(null, "", sid ? `?id=${sid}` : location.pathname);
  };

  const tiles: [string, string][] = [
    [stats ? stats.sessions.toLocaleString("en-US") : "–", "sessions closed"],
    [stats ? stats.seconds.toLocaleString("en-US") : "–", "seconds metered"],
    [stats ? Number(stats.paid).toFixed(4) : "–", "USDG paid for compute"],
    [stats ? stats.accounts.toLocaleString("en-US") : "–", "accounts (keys)"],
    [node ? Number(node.rate).toString() : "0.0004", "USDG per second"],
  ];

  return (
    <>
      <div className="px-3 sm:px-6">
        <div className="flex items-center gap-2 font-mono text-[12px] text-mute">
          <LiveDot on={!!stats && !error} /> {error ? "OFFLINE" : "LIVE"} · {API.replace(/^https?:\/\//, "")} {at && <>· updated {at.toLocaleTimeString()}</>}
        </div>
        <h1 className="h-section mt-3">Tickbox Scan</h1>
        <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed text-mute">Every sandbox session the node has closed, with the receipt it signed. Open one and your browser checks the signature itself, so you never have to take our word for it.</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map(([v, l]) => (
          <div key={l} className="panel px-5 py-5"><div className="font-mono text-[24px] tabular-nums">{v}</div><div className="mt-1 text-[12px] text-mute">{l}</div></div>
        ))}
      </div>

      <form className="panel mt-4 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); const s = sessionFrom(input); setBad(!s); if (s) show(s); }}>
        <h2 className="text-[16px] font-semibold">Check a receipt</h2>
        <p className="mt-1 text-[13px] text-mute">Paste a session id or a receipt link. The CLI and the MCP server print both after every run.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`0x… session id, or ${API}/v1/receipts/0x…`} className={`field font-mono text-[13px] ${bad ? "border-bad" : ""}`} />
          <button className="btn-dark shrink-0">Open receipt</button>
        </div>
        {bad && <p className="mt-2 text-[12px] text-bad">That does not contain a session id (0x followed by 64 hex characters).</p>}
      </form>

      <div id="detail" className="scroll-mt-24">{id && <Detail id={id} onClose={() => show(null)} />}</div>

      <div className="panel mt-4 overflow-hidden">
        <div className="px-5 pt-5 sm:px-6">
          <h2 className="text-[16px] font-semibold">Latest sessions</h2>
          <p className="mt-1 text-[13px] text-mute">Newest first. Select a row to open its receipt.</p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead className="bg-soft text-[12px] text-mute"><tr><th className="px-6 py-2.5 font-medium">Closed</th><th className="px-3 font-medium">Session</th><th className="px-3 font-medium">Worker</th><th className="px-3 text-right font-medium">Seconds</th><th className="px-6 text-right font-medium">Paid (USDG)</th></tr></thead>
            <tbody className="divide-y divide-line">
              {!stats && <tr><td colSpan={5} className="px-6 py-6 text-mute">{error ? "The node is not answering right now." : "Loading…"}</td></tr>}
              {stats && stats.recent.length === 0 && <tr><td colSpan={5} className="px-6 py-6 text-mute">No closed sessions yet.</td></tr>}
              {stats?.recent.map((r) => (
                <tr key={r.session} onClick={() => show(r.session)} className={`cursor-pointer hover:bg-soft ${id === r.session ? "bg-soft" : ""}`}>
                  <td className="px-6 py-3 text-mute">{ago(r.closed)}</td>
                  <td className="px-3 font-mono">{short(r.session)}</td>
                  <td className="px-3">{r.worker}</td>
                  <td className="px-3 text-right font-mono">{r.seconds}</td>
                  <td className="px-6 text-right font-mono">{Number(r.paid).toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <AnchorsTable />
    </>
  );
}
