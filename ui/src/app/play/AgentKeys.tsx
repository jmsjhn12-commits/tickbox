"use client";
// Agent keys: sub-keys of this browser's account key, each with a spend limit, an expiry and allowed workers.
// The new private key is made here, signs its own grant, and is handed to the user once as a file. It is never sent.
import { useCallback, useEffect, useState } from "react";
import { Copy } from "@/components/ui";
import { createAgentKey, listKeys, revokeKey, short, type KeyView } from "@/lib/api";
import { pkcs8Pem, type Key } from "@/lib/crypto";

const EXPIRY: [string, number | null][] = [["1 hour", 3600e3], ["24 hours", 864e5], ["7 days", 7 * 864e5], ["Never", null]];
const WORKERS = ["python", "node", "shell"];

type Fresh = { id: string; pem: string; label: string | null };

export default function AgentKeys({ account }: { account: Key | null }) {
  const [keys, setKeys] = useState<KeyView[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [budget, setBudget] = useState("1.00");
  const [expiry, setExpiry] = useState(1);
  const [workers, setWorkers] = useState<string[]>(["python", "shell"]);
  const [label, setLabel] = useState("my-agent");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<Fresh | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!account) return;
    try { setKeys((await listKeys(account)).keys); setErr(null); } catch (e) { setErr((e as Error).message); }
  }, [account]);
  useEffect(() => { load(); }, [load]);

  async function create() {
    if (!account) return;
    setBusy(true); setErr(null);
    try {
      const ms = EXPIRY[expiry][1];
      const { view, sub } = await createAgentKey(account, {
        budget, expires: ms ? new Date(Date.now() + ms).toISOString() : null,
        workers: workers.length && workers.length < WORKERS.length ? workers : null, label: label.trim() || null,
      });
      setFresh({ id: view.key, pem: pkcs8Pem(sub.priv), label: view.label });
      await load();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function revoke(id: string) {
    if (!account) return;
    setConfirm(null); setBusy(true);
    try { await revokeKey(account, id); await load(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  function download(f: Fresh) {
    const url = URL.createObjectURL(new Blob([f.pem], { type: "application/x-pem-file" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${f.id}.key` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const run = fresh ? `TICKBOX_KEY=./${fresh.id}.key npx tickbox run --cloud -- echo hello` : "";
  const mcp = fresh ? `claude mcp add tickbox -e TICKBOX_KEY=/path/${fresh.id}.key -- npx -y tickbox mcp` : "";
  const bOk = /^\d+(\.\d{1,6})?$/.test(budget) && Number(budget) > 0;

  return (
    <div className="panel mt-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Agent keys</div>
          <h2 className="mt-1 text-[22px] font-semibold tracking-tight">Give every agent its own key.</h2>
          <p className="mt-1 max-w-[560px] text-[14px] text-mute">A spend limit, an expiry and the workers it may use. Paid from this account, revocable any time. The key is made in your browser and shown to you once.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="tile p-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-[12px] font-medium text-mute">Spend limit (USDG)</span>
              <input value={budget} onChange={(e) => setBudget(e.target.value.trim())} inputMode="decimal" className={`field mt-1 font-mono ${bOk ? "" : "border-bad"}`} /></label>
            <label className="block"><span className="text-[12px] font-medium text-mute">Label</span>
              <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={64} className="field mt-1" /></label>
          </div>
          <div className="mt-3 text-[12px] font-medium text-mute">Expires</div>
          <div className="mt-1 grid grid-cols-4 gap-1 rounded-[12px] border border-line bg-card p-1">
            {EXPIRY.map(([l], i) => <button key={l} type="button" onClick={() => setExpiry(i)} className={`rounded-[9px] py-1.5 text-[12px] transition ${expiry === i ? "bg-ink text-white" : "text-mute hover:bg-soft"}`}>{l}</button>)}
          </div>
          <div className="mt-3 text-[12px] font-medium text-mute">Workers</div>
          <div className="mt-1 flex gap-2">
            {WORKERS.map((w) => (
              <label key={w} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition ${workers.includes(w) ? "border-ink bg-card" : "border-line text-mute"}`}>
                <input type="checkbox" className="accent-black" checked={workers.includes(w)} onChange={(e) => setWorkers((ws) => (e.target.checked ? [...ws, w] : ws.filter((x) => x !== w)))} />{w}
              </label>
            ))}
          </div>
          <button type="button" disabled={!account || busy || !bOk || !workers.length} onClick={create} className="btn-dark mt-4 w-full">{busy ? "Working…" : "Create agent key"}</button>
          {err && <p className="mt-2 text-[12px] text-bad">{err}</p>}
        </div>

        <div>
          {fresh && (
            <div className="row-in mb-3 rounded-[16px] border border-ink/80 bg-card p-4 shadow-lift">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold">Key created · {short(fresh.id, 8, 6)}</span>
                <button type="button" onClick={() => setFresh(null)} className="text-[12px] text-mute hover:text-ink">Done, hide it</button>
              </div>
              <p className="mt-1 text-[12px] text-bad">This is the only time the private key is shown. Download it now; it is not stored anywhere else.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => download(fresh)} className="btn-dark h-9 px-4 text-[13px]">Download {short(fresh.id, 6, 4)}.key</button>
                <Copy text={fresh.pem} label="Copy key" className="btn-light h-9 px-4 text-[13px]" />
              </div>
              {[["CLI", run], ["Claude Code (MCP)", mcp]].map(([l, c]) => (
                <div key={l} className="term mt-3 p-3 text-[11.5px]">
                  <div className="flex items-center justify-between"><span className="text-white/40">{l}</span><Copy text={c} label="Copy" className="btn h-7 px-2.5 text-[11px] bg-white/10 text-white hover:bg-white/20" /></div>
                  <code className="mt-1 block break-all text-white">{c}</code>
                </div>
              ))}
            </div>
          )}
          <div className="overflow-hidden rounded-[16px] border border-line">
            <div className="flex items-center justify-between bg-soft px-4 py-2.5 text-[12px] text-mute">
              <span>{keys ? `${keys.length} key${keys.length === 1 ? "" : "s"}` : "Loading…"}</span>
              <button type="button" onClick={load} className="hover:text-ink">Refresh</button>
            </div>
            {keys?.length === 0 && <div className="px-4 py-5 text-[13px] text-mute">No agent keys yet.</div>}
            <ul className="divide-y divide-line">
              {keys?.map((k) => (
                <li key={k.key} className="row-in flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[13px]">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{k.label ?? "unnamed"}</span>
                      <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${k.status === "active" ? "bg-ok/12 text-ok" : "bg-soft text-mute"}`}>{k.status}</span>
                    </div>
                    <div className="font-mono text-[11px] text-mute">{short(k.key, 8, 6)} · {k.workers?.join(", ") ?? "all workers"} · {k.expires ? `expires ${new Date(k.expires).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : "no expiry"}</div>
                  </div>
                  <div className="text-right font-mono text-[12px]"><span>{Number(k.left).toFixed(4)}</span><span className="text-mute"> / {Number(k.budget).toFixed(2)} left</span></div>
                  {k.status === "active" && (confirm === k.key ? (
                    <span className="flex gap-1">
                      <button type="button" disabled={busy} onClick={() => revoke(k.key)} className="btn h-8 bg-bad px-3 text-[12px] text-white">Revoke</button>
                      <button type="button" onClick={() => setConfirm(null)} className="btn-light h-8 px-3 text-[12px]">Cancel</button>
                    </span>
                  ) : <button type="button" onClick={() => setConfirm(k.key)} className="btn-light h-8 px-3 text-[12px]">Revoke…</button>)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
