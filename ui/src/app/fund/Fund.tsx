"use client";
import { useEffect, useState } from "react";
import { useNode, Copy } from "@/components/ui";
import { short } from "@/lib/api";
import { CHAIN, ENV_TOKEN, ENV_VAULT, approveData, connect, depositData, eth, send, toUnits, waitReceipt } from "@/lib/chain";

type Step = { label: string; state: "todo" | "wait" | "done" | "error"; tx?: string; note?: string };

export default function Fund() {
  const node = useNode();
  const dep = node?.deposit;
  const vault = dep?.vault || ENV_VAULT;
  const token = dep?.token || ENV_TOKEN;
  const chainId = dep?.chainId ?? CHAIN.id;
  const confirmations = dep?.confirmations ?? 3;
  const open = !!vault;

  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("5.00");
  const [wallet, setWallet] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [hasEth, setHasEth] = useState(true);
  useEffect(() => { setHasEth(!!eth()); const a = new URLSearchParams(location.search).get("account"); if (a) setAccount(a.trim()); }, []);

  const acctOk = /^0x[0-9a-fA-F]{40}$/.test(account);
  let units: bigint | null = null, amtErr: string | null = null;
  try { units = toUnits(amount); } catch (e) { amtErr = (e as Error).message; }

  async function onConnect() {
    setErr(null);
    try { setWallet(await connect()); } catch (e) { setErr((e as Error).message); }
  }

  async function onDeposit() {
    if (!wallet || !units || !acctOk || !vault) return;
    setErr(null); setBusy(true);
    const s: Step[] = [{ label: "Approve USDG for the vault", state: "wait" }, { label: "Deposit to your Tickbox account", state: "todo" }, { label: `Node credits after ${confirmations} confirmations`, state: "todo" }];
    const set = (i: number, p: Partial<Step>) => { s[i] = { ...s[i], ...p }; setSteps([...s]); };
    setSteps([...s]);
    try {
      const a = await send(wallet, token, approveData(vault, units));
      set(0, { tx: a }); await waitReceipt(a); set(0, { state: "done" }); set(1, { state: "wait" });
      const d = await send(wallet, vault, depositData(account.toLowerCase(), units));
      set(1, { tx: d }); await waitReceipt(d); set(1, { state: "done" });
      set(2, { state: "wait", note: "Check it landed: npx tickbox account --cloud" });
    } catch (e) {
      const i = s.findIndex((x) => x.state === "wait");
      if (i >= 0) set(i, { state: "error" });
      setErr((e as { shortMessage?: string; message: string }).shortMessage || (e as Error).message);
    } finally { setBusy(false); }
  }

  const info: [string, string, string?][] = [
    ["USDG", "pays in", token],
    [CHAIN.name, `chain ${chainId}`],
    [vault ? short(vault, 6, 6) : "not deployed yet", "vault contract", vault || undefined],
    [`${confirmations} blocks`, "credited after"],
  ];

  return (
    <div className="mx-auto max-w-[640px]">
      <div className="px-1">
        <div className="eyebrow">Fund</div>
        <h1 className="h-section mt-2">Fund your account.</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mute">Your Tickbox account is the key on your machine. Pay into it from any wallet and the node credits it once the deposit is confirmed.</p>
      </div>

      <div className="panel mt-6 p-5 sm:p-7">
        <div className="grid grid-cols-2 gap-2">
          {info.map(([v, l, link]) => (
            <div key={l} className="tile px-4 py-3">
              <div className="font-mono text-[13px] font-medium break-all">{link && link.startsWith("0x") ? <a className="hover:underline" href={`${CHAIN.explorer}/address/${link}`}>{v}</a> : v}</div>
              <div className="text-[12px] text-mute">{l}</div>
            </div>
          ))}
        </div>

        {!open && (
          <div className="mt-5 rounded-[14px] border border-line bg-soft px-4 py-3 text-[13px] text-mute">
            <span className="font-semibold text-ink">Deposits open after launch.</span> The vault contract is not live on this node yet. Your account already has a free trial: run <span className="font-mono text-ink">npx tickbox run --cloud -- echo hello</span>.
          </div>
        )}

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-mute">Tickbox account</span>
          <input value={account} onChange={(e) => setAccount(e.target.value.trim())} placeholder="0x… (run: npx tickbox account)" className={`field mt-1.5 font-mono text-[13px] ${account && !acctOk ? "border-bad" : ""}`} />
          {account && !acctOk && <span className="mt-1 block text-[12px] text-bad">An account is 0x followed by 40 hex characters.</span>}
        </label>
        <label className="mt-3 block">
          <span className="text-[13px] font-medium text-mute">Amount (USDG)</span>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={`field mt-1.5 font-mono ${amtErr ? "border-bad" : ""}`} />
          <span className={`mt-1 block text-[12px] ${amtErr ? "text-bad" : "text-mute"}`}>{amtErr ?? (units ? `Covers about ${(Number(units) / 400).toLocaleString("en-US")} seconds of cloud time` : "")}</span>
        </label>

        <div className="mt-5 flex flex-wrap gap-2">
          {wallet ? <span className="chip font-mono">wallet {short(wallet)}</span>
            : <button type="button" disabled={!open} onClick={onConnect} className="btn-light">{hasEth || !open ? "Connect wallet" : "No wallet found"}</button>}
          <button type="button" disabled={!open || !wallet || !acctOk || !units || busy} onClick={onDeposit} className="btn-dark">{busy ? "Working…" : "Deposit"}</button>
        </div>
        {err && <p className="mt-3 rounded-[12px] bg-bad/5 px-3 py-2 text-[13px] text-bad">{err}</p>}

        {steps.length > 0 && (
          <ol className="mt-5 space-y-2">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-3 rounded-[12px] border border-line px-3 py-2.5 text-[13px]">
                <span className={`grid size-6 place-items-center rounded-full text-[11px] ${s.state === "done" ? "bg-ok/15 text-ok" : s.state === "error" ? "bg-bad/15 text-bad" : s.state === "wait" ? "bg-ink text-white" : "bg-soft text-mute"}`}>
                  {s.state === "done" ? "✓" : s.state === "error" ? "✗" : s.state === "wait" ? "…" : "·"}
                </span>
                <span className="flex-1">{s.label}{s.note && <span className="block font-mono text-[11px] text-mute">{s.note}</span>}</span>
                {s.tx && <a className="font-mono text-[12px] text-mute hover:text-ink" href={`${CHAIN.explorer}/tx/${s.tx}`}>{short(s.tx)}</a>}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="panel mt-4 p-5 sm:p-7 text-[14px] leading-relaxed text-mute">
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Get your account id: <span className="font-mono text-ink">npx tickbox account</span> <Copy text="npx tickbox account" className="btn-light ml-1 h-7 px-2.5 text-[11px]" /></li>
          <li>Deposit here. Your wallet asks twice: approve the amount, then deposit.</li>
          <li>Check it landed: <span className="font-mono text-ink">npx tickbox account --cloud</span></li>
        </ol>
        <p className="mt-4 text-[13px]">Deposits pay for compute on this node and cannot be withdrawn back to your wallet. Unused session budget always returns to your balance.</p>
      </div>
    </div>
  );
}
