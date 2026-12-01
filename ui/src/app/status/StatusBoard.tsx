"use client";
import { useEffect, useState } from "react";
import { API, getAnchors, type Anchor } from "@/lib/api";
import { LiveDot } from "@/components/ui";

type Check = { name: string; path: string; ok: boolean | null; ms: number | null; detail?: string };

const CHECKS: [string, string][] = [["Node API", "/v1/node"], ["Session ledger", "/v1/stats"], ["Receipt anchoring", "/v1/anchors"]];

export default function StatusBoard() {
  const [checks, setChecks] = useState<Check[]>(CHECKS.map(([name, path]) => ({ name, path, ok: null, ms: null })));
  const [at, setAt] = useState<Date | null>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  useEffect(() => {
    let on = true;
    const run = async () => {
      const res = await Promise.all(CHECKS.map(async ([name, path]) => {
        const t0 = performance.now();
        try {
          const r = await fetch(API + path, { cache: "no-store" });
          const ms = Math.round(performance.now() - t0);
          return { name, path, ok: r.ok, ms, detail: r.ok ? undefined : `HTTP ${r.status}` };
        } catch { return { name, path, ok: false, ms: null, detail: "no answer" }; }
      }));
      if (!on) return;
      setChecks(res); setAt(new Date());
      getAnchors().then((d) => on && setAnchor(d.anchors[0] ?? null)).catch(() => {});
    };
    run();
    const t = setInterval(run, 15_000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const all = checks.every((c) => c.ok === true), any = checks.some((c) => c.ok === false);
  return (
    <div className="not-prose">
      <div className={`flex items-center gap-3 rounded-[16px] border p-4 ${any ? "border-bad/30 bg-bad/5" : "border-line bg-soft"}`}>
        <LiveDot on={all} />
        <span className="text-[16px] font-medium">{checks.some((c) => c.ok === null) ? "Checking…" : all ? "All systems operational" : "Some checks are failing"}</span>
        <span className="ml-auto font-mono text-[12px] text-mute">{at ? `checked ${at.toLocaleTimeString()}` : ""}</span>
      </div>
      <ul className="mt-4 divide-y divide-line rounded-[16px] border border-line">
        {checks.map((c) => (
          <li key={c.path} className="flex items-center gap-3 px-4 py-3.5">
            <span className={`size-2.5 rounded-full ${c.ok === null ? "bg-faint" : c.ok ? "bg-ok" : "bg-bad"}`} />
            <span className="text-[14px] font-medium">{c.name}</span>
            <code className="hidden text-[12px] text-mute sm:inline">{c.path}</code>
            <span className="ml-auto font-mono text-[12.5px] text-mute">{c.ok === null ? "…" : c.ok ? `${c.ms} ms` : c.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[13px] text-mute">
        Last anchor batch: {anchor ? `#${anchor.n} · ${anchor.receipts} receipts · ${anchor.status === "on-chain" ? "on Robinhood Chain" : "sealed, waiting for the anchor contract"}` : "none yet"}.
        {" "}Endpoint: <span className="font-mono">{API.replace(/^https?:\/\//, "")}</span>
      </p>
    </div>
  );
}
