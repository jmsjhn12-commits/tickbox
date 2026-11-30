"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, LiveDot } from "@/components/ui";
import { loadKey, resetKey, type Key } from "@/lib/crypto";
import { exec, getAccount, openSession, stopSession, short, type Account } from "@/lib/api";
import { verifyReceipt, type Receipt, type Verdict } from "@/lib/receipt";
import AgentKeys from "./AgentKeys";

type Worker = "python" | "node" | "shell";
const WORKERS: [Worker, string][] = [["python", "Python 3.12"], ["node", "Node 24"], ["shell", "Shell"]];
const EXAMPLES: { label: string; worker: Worker; code: string }[] = [
  { label: "Count primes below a million", worker: "python", code: `import time
t = time.time()
n = 1_000_000
sieve = bytearray([1]) * n
sieve[0:2] = b"\\x00\\x00"
for i in range(2, int(n ** 0.5) + 1):
    if sieve[i]:
        sieve[i*i::i] = bytes(len(range(i*i, n, i)))
print(sum(sieve), "primes below", n)
print(f"took {time.time() - t:.2f}s")` },
  { label: "Is the network really off?", worker: "python", code: `import socket
for host in [("1.1.1.1", 443), ("example.com", 80)]:
    try:
        socket.create_connection(host, timeout=3)
        print(host[0], "-> reachable")
    except OSError as e:
        print(host[0], "-> blocked:", e)` },
  { label: "What the sandbox looks like", worker: "shell", code: `echo "user: $(id)"
echo "cwd:  $(pwd)"
echo "--- /"
ls /
echo "--- limits"
ulimit -a 2>/dev/null | head -8
echo "--- try to write outside /work"
touch /usr/x 2>&1 || true` },
  { label: "Hello from Node", worker: "node", code: `const os = require("os");
console.log("node", process.version, "on", os.platform());
console.log("6 * 7 =", 6 * 7);` },
];

const q = (s: string) => "'" + s.replace(/'/g, "'\\''") + "'";
const toCmd = (w: Worker, code: string) => (w === "python" ? `python3 -c ${q(code)}` : w === "node" ? `node -e ${q(code)}` : `sh -c ${q(code)}`);
const b64u = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

type Status = "IDLE" | "OPENING" | "RUNNING" | "OPEN" | "CLOSING" | "CLOSED";
type Line = { s: "stdout" | "stderr" | "info"; t: string };
type Cell = { id: number; code: string; out: Line[]; exit: number | null; running: boolean };
const HOLD_ONCE = "0.01";
const HOLD_NOTEBOOK = "0.05";

export default function Playground() {
  const [key, setKey] = useState<Key | null>(null);
  const [acct, setAcct] = useState<Account | null>(null);
  const [acctErr, setAcctErr] = useState<string | null>(null);
  const [mode, setMode] = useState<"once" | "notebook">("once");
  const [worker, setWorker] = useState<Worker>("python");
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [status, setStatus] = useState<Status>("IDLE");
  const [out, setOut] = useState<Line[]>([]);
  const [exit, setExit] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [maxSec, setMaxSec] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cells, setCells] = useState<Cell[]>([]);
  const session = useRef<{ id: string; opened: number } | null>(null);
  const nextCell = useRef(1);
  const outRef = useRef<HTMLPreElement>(null);

  const refresh = useCallback(async (k: Key) => {
    try { setAcct(await getAccount(k)); setAcctErr(null); } catch (e) { setAcctErr((e as Error).message); }
  }, []);

  useEffect(() => {
    const k = loadKey(); setKey(k); refresh(k);
    const h = new URLSearchParams(location.hash.slice(1));
    const w = h.get("w") as Worker | null, c = h.get("c");
    if (w && WORKERS.some(([x]) => x === w)) setWorker(w);
    if (c) { try { setCode(unb64u(c)); } catch {} }
  }, [refresh]);

  const [liveMs, setLiveMs] = useState<number | null>(null);
  useEffect(() => {
    if (status !== "RUNNING" && status !== "OPEN" && status !== "OPENING") { setLiveMs(null); return; }
    let raf = 0;
    const loop = () => {
      const s = session.current;
      if (s) {
        const ms = Math.min((maxSec || Infinity) * 1000, Math.max(0, Date.now() - s.opened));
        setLiveMs(ms);
        setElapsed(Math.max(1, Math.ceil(ms / 1000)));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [status, maxSec]);

  useEffect(() => { outRef.current?.scrollTo({ top: outRef.current.scrollHeight }); }, [out]);

  const busy = status === "OPENING" || status === "RUNNING" || status === "CLOSING";
  const sessionOpen = !!session.current && status !== "CLOSED" && status !== "IDLE";

  async function open(budget: string) {
    if (!key) throw new Error("no key");
    setErr(null); setReceipt(null); setVerdict(null); setExit(null); setElapsed(0);
    setStatus("OPENING");
    const s = await openSession(key, worker, budget);
    session.current = { id: s.session, opened: Date.parse(s.opened) };
    setMaxSec(s.maxSeconds);
    return s;
  }
  async function close() {
    if (!key || !session.current) return;
    setStatus("CLOSING");
    const { receipt: r } = await stopSession(key, session.current.id);
    setReceipt(r); setVerdict(verifyReceipt(r)); setElapsed(r.seconds);
    setStatus("CLOSED");
    session.current = null;
    refresh(key);
  }
  const fail = (e: unknown) => {
    const m = (e as Error).message;
    setErr(m); setStatus(session.current ? "OPEN" : "IDLE");
  };

  async function runOnce() {
    if (!key) return;
    const cmd = toCmd(worker, code);
    if (cmd.length > 8192) { setErr("code is too long (8 KB max per command)"); return; }
    setOut([]);
    try {
      await open(HOLD_ONCE);
      setStatus("RUNNING");
      const r = await exec(key, session.current!.id, cmd, (s, t) => setOut((o) => [...o, { s, t }]));
      setExit(r.code);
      if (r.closed) setOut((o) => [...o, { s: "info", t: "\n[the budget ran out; the sandbox was stopped]\n" }]);
      await close();
    } catch (e) {
      fail(e);
      if (session.current) await close().catch(() => {});
    }
  }

  async function startNotebook() {
    try {
      await open(HOLD_NOTEBOOK);
      setStatus("OPEN");
      setCells([{ id: nextCell.current++, code, out: [], exit: null, running: false }]);
    } catch (e) { fail(e); }
  }
  async function runCell(id: number) {
    if (!key || !session.current) return;
    const cell = cells.find((c) => c.id === id); if (!cell) return;
    const upd = (f: (c: Cell) => Cell) => setCells((cs) => cs.map((c) => (c.id === id ? f(c) : c)));
    upd((c) => ({ ...c, out: [], exit: null, running: true }));
    setStatus("RUNNING"); setErr(null);
    try {
      const r = await exec(key, session.current.id, toCmd(worker, cell.code), (s, t) => upd((c) => ({ ...c, out: [...c.out, { s, t }] })));
      upd((c) => ({ ...c, exit: r.code, running: false }));
      setExit(r.code);
      if (r.closed) { setStatus("CLOSING"); await close(); return; }
      setStatus("OPEN");
    } catch (e) { upd((c) => ({ ...c, running: false })); fail(e); }
  }

  const share = () => `${location.origin}${location.pathname}#w=${worker}&c=${b64u(code)}`;
  const usdg = liveMs !== null ? ((liveMs / 1000) * 0.0004).toFixed(5) : (elapsed * 0.0004).toFixed(4);
  const secShown = liveMs !== null ? (liveMs / 1000).toFixed(1) : String(elapsed);
  const holdLabel = mode === "once" ? `Holds ${HOLD_ONCE} USDG (up to 25 s). Unused seconds return to the balance.` : `Holds ${HOLD_NOTEBOOK} USDG (up to 125 s) while the notebook is open. Closes itself after 2 idle minutes.`;
  const lowFunds = err && /balance too low/i.test(err);

  return (
    <>
    <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="panel p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[16px] bg-soft px-4 py-3">
          <div>
            <div className="text-[11px] text-mute">Account (key in this browser)</div>
            <div className="font-mono text-[13px]" title={key?.id} data-account={key?.id}>{key ? short(key.id, 10, 6) : "…"}</div>
          </div>
          <div>
            <div className="text-[11px] text-mute">Balance</div>
            <div className="font-mono text-[13px]">{acct ? `${Number(acct.balance).toFixed(4)} USDG` : acctErr ? "node offline" : "…"}</div>
          </div>
          {acct?.trial && <span className="chip border-ok/30 text-ok">+{Number(acct.trial).toFixed(2)} USDG free trial</span>}
          <div className="ml-auto flex gap-1.5">
            {key && <Copy text={key.id} label="Copy id" className="btn-light h-9 px-3 text-[13px]" />}
            {key && <a href={`/fund/?account=${key.id}`} className="btn-light h-9 px-3 text-[13px]">Fund</a>}
            <button type="button" disabled={busy || sessionOpen} onClick={() => { const k = resetKey(); setKey(k); setAcct(null); refresh(k); }} className="btn-light h-9 px-3 text-[13px]">New key</button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-1 rounded-full bg-soft p-1 text-[13px]">
          {([["once", "Run once"], ["notebook", "Notebook"]] as const).map(([k, l]) => (
            <button key={k} type="button" disabled={busy || sessionOpen} onClick={() => setMode(k)} className={`flex-1 rounded-full py-2 transition ${mode === k ? "bg-card font-medium shadow-soft" : "text-mute"}`}>{l}</button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-mute">{mode === "once" ? "One command, one session, one receipt." : "One session, many cells. /work keeps its files between cells."}</p>

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-[14px] border border-line p-1">
          {WORKERS.map(([w, l]) => (
            <button key={w} type="button" disabled={sessionOpen} onClick={() => setWorker(w)} className={`rounded-[10px] py-2 text-[13px] transition ${worker === w ? "bg-ink text-white" : "text-mute hover:bg-soft"}`}>{l}</button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="text-[12px] font-medium text-mute">Example</span>
          <select className="field mt-1" defaultValue="0" onChange={(e) => { const ex = EXAMPLES[Number(e.target.value)]; if (!sessionOpen) setWorker(ex.worker); setCode(ex.code); }}>
            {EXAMPLES.map((ex, i) => <option key={ex.label} value={i}>{ex.label}</option>)}
          </select>
        </label>

        {mode === "once" || !sessionOpen ? (
          <label className="mt-3 block">
            <span className="text-[12px] font-medium text-mute">Code</span>
            <textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} rows={11} className="term mt-1 w-full resize-y p-4 outline-none" />
          </label>
        ) : (
          <div className="mt-3 space-y-3">
            {cells.map((c, i) => (
              <div key={c.id} className="rounded-[16px] border border-line p-2">
                <div className="flex items-center justify-between px-2 pb-2 font-mono text-[11px] text-mute">
                  <span>[{i + 1}]</span>
                  <span>{c.running ? "running…" : c.exit !== null ? `exit ${c.exit}` : ""}</span>
                </div>
                <textarea value={c.code} onChange={(e) => setCells((cs) => cs.map((x) => (x.id === c.id ? { ...x, code: e.target.value } : x)))} spellCheck={false} rows={5} className="term w-full resize-y p-3 outline-none" />
                {c.out.length > 0 && <pre className="mt-2 max-h-56 overflow-auto rounded-[12px] bg-soft p-3 font-mono text-[12px] whitespace-pre-wrap">{c.out.map((l, j) => <span key={j} className={l.s === "stderr" ? "text-bad" : ""}>{l.t}</span>)}</pre>}
                <div className="mt-2 flex justify-end"><button type="button" disabled={busy} onClick={() => runCell(c.id)} className="btn-dark h-9 px-4 text-[13px]">Run cell</button></div>
              </div>
            ))}
            <button type="button" disabled={busy} onClick={() => setCells((cs) => [...cs, { id: nextCell.current++, code: "", out: [], exit: null, running: false }])} className="btn-light w-full">+ Add cell</button>
          </div>
        )}

        <p className="mt-3 text-[12px] text-mute">{holdLabel}</p>
        {err && (
          <div className="mt-3 rounded-[14px] border border-bad/30 bg-bad/5 px-4 py-3 text-[13px] text-bad">
            {err}{lowFunds && key && <> · <a className="underline" href={`/fund/?account=${key.id}`}>fund this account</a></>}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Copy text={typeof window === "undefined" ? "" : share()} label="Copy share link" />
          {mode === "once" ? (
            <button type="button" disabled={busy || !key} onClick={runOnce} className="btn-dark ml-auto">{busy ? "Running…" : "Run in the sandbox"}</button>
          ) : sessionOpen ? (
            <button type="button" disabled={busy} onClick={() => close().catch(fail)} className="btn-dark ml-auto">Stop &amp; get receipt</button>
          ) : (
            <button type="button" disabled={busy || !key} onClick={startNotebook} className="btn-dark ml-auto">Open notebook session</button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="panel p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold">Session</h2>
            <span className={`chip font-mono transition-colors duration-300 ${status === "RUNNING" ? "pulse-ring border-ok/40 text-ok" : status === "CLOSED" ? "text-ink" : ""}`}><LiveDot on={status === "RUNNING" || status === "OPEN"} /> {status}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[[secShown, "seconds"], [usdg, "USDG so far"], [exit === null ? "–" : String(exit), "exit code"]].map(([v, l]) => (
              <div key={l} className={`tile px-3 py-3 transition-shadow duration-500 ${status === "RUNNING" ? "shadow-soft" : ""}`}><div className="font-mono text-[20px] tabular-nums">{v}</div><div className="text-[11px] text-mute">{l}</div></div>
            ))}
          </div>
          {mode === "once" && (
            <pre ref={outRef} className="term mt-4 h-64 overflow-auto p-4 text-[12.5px] whitespace-pre-wrap">
              {out.length === 0 && status !== "RUNNING" && status !== "OPENING" ? <span className="text-white/40">Output shows up here as the sandbox prints it.</span>
                : out.map((l, i) => <span key={i} className={l.s === "stderr" ? "text-[#ff9b9b]" : l.s === "info" ? "text-white/50" : ""}>{l.t}</span>)}
              {(status === "RUNNING" || status === "OPENING") && <span className="caret text-white/80" />}
            </pre>
          )}
        </div>

        {receipt && verdict && (
          <div key={receipt.session} className="row-in panel p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">Receipt</h2>
              <span className={`font-mono text-[12px] ${verdict.ok ? "text-ok" : "text-bad"}`}>{verdict.ok ? "✓ verified in your browser" : "✗ does not verify"}</span>
            </div>
            <dl className="mt-3 grid grid-cols-[96px_1fr] gap-y-1.5 font-mono text-[12px]">
              {([["session", short(receipt.session, 10, 6)], ["worker", receipt.worker], ["seconds", String(receipt.seconds)], ["paid", receipt.paid], ["refund", receipt.refund], ["status", receipt.status], ["output", short(String(receipt.output), 16, 6)], ["node", short(receipt.node.id, 10, 6)]] as const).map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-mute">{k}</dt><dd className="break-all">{v}</dd></div>
              ))}
            </dl>
            <ul className="mt-4 space-y-1.5">
              {verdict.checks.map((c) => <li key={c.name} className="flex gap-2 text-[12px]"><span className={c.ok ? "text-ok" : "text-bad"}>{c.ok ? "✓" : "✗"}</span><span className="font-medium">{c.name}</span><span className="text-mute">{c.detail}</span></li>)}
            </ul>
            <div className="mt-4 flex gap-2">
              <a href={`/scan/?id=${receipt.session}`} className="btn-light h-9 px-4 text-[13px]">Open in Scan</a>
              <Copy text={JSON.stringify(receipt, null, 2)} label="Copy JSON" className="btn-light h-9 px-4 text-[13px]" />
            </div>
          </div>
        )}
      </div>
    </div>
    <AgentKeys account={key} />
    </>
  );
}
