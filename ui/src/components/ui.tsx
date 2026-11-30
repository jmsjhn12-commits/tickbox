"use client";
import { useEffect, useState } from "react";
import { copyText } from "@/lib/site";
import { getNode, getStats, type NodeInfo, type Stats } from "@/lib/api";

export function Logo({ size = 28 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" width={size} height={size} alt="" className="shrink-0" />;
}

export const IconX = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={p.className} fill="currentColor" aria-hidden><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h6.9l4.8 6.3L18.9 2Zm-1.2 18h1.9L6.4 3.9H4.4L17.7 20Z" /></svg>
);
export const IconGitHub = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={p.className} fill="currentColor" aria-hidden><path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.8 18.3 5 18.3 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" /></svg>
);
export const IconNpm = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={p.className} fill="currentColor" aria-hidden><path d="M0 7v8h6.7v1.3H12V15h12V7H0Zm6.7 6.7H5.3v-4H4v4H1.3V8.3h5.4v5.4Zm4 0v1.3H8V8.3h5.3v5.4h-2.6Zm12 0h-1.4v-4H20v4h-1.3v-4h-1.4v4h-2.6V8.3h8v5.4ZM10.7 9.7H12v2.6h-1.3V9.7Z" /></svg>
);

export function Copy({ text, label = "Copy", done = "Copied", className = "btn-light" }: { text: string; label?: string; done?: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className={`${className} relative overflow-hidden`} onClick={async () => { if (await copyText(text)) { setOk(true); setTimeout(() => setOk(false), 1600); } }}>
      <span className={`inline-flex items-center gap-1.5 transition-all duration-300 ${ok ? "-translate-y-full opacity-0" : ""}`}>{label}</span>
      <span aria-live="polite" className={`absolute inset-0 flex items-center justify-center gap-1.5 transition-all duration-300 ${ok ? "" : "translate-y-full opacity-0"}`}>
        {done} <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 8.5 3 3 7-7" pathLength={1} strokeDasharray="1" strokeDashoffset={ok ? 0 : 1} style={{ transition: "stroke-dashoffset .4s .1s" }} /></svg>
      </span>
    </button>
  );
}

export function LiveDot({ on = true }: { on?: boolean }) {
  return (
    <span className="relative inline-flex size-2">
      {on && <span className="absolute inset-0 animate-ping rounded-full bg-ok/50" />}
      <span className={`relative inline-flex size-2 rounded-full ${on ? "bg-ok" : "bg-faint"}`} />
    </span>
  );
}

export function useStats(every = 10_000) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState<Date | null>(null);
  useEffect(() => {
    let on = true;
    const load = () => getStats().then((s) => { if (on) { setStats(s); setError(null); setAt(new Date()); } }).catch((e) => on && setError(e.message));
    load();
    const t = setInterval(load, every);
    return () => { on = false; clearInterval(t); };
  }, [every]);
  return { stats, error, at };
}

export function useNode() {
  const [node, setNode] = useState<NodeInfo | null>(null);
  useEffect(() => { let on = true; getNode().then((n) => on && setNode(n)).catch(() => {}); return () => { on = false; }; }, []);
  return node;
}

export function SubNav({ active }: { active?: "play" | "scan" | "fund" | "docs" }) {
  const links = [["play", "/play/", "Play"], ["scan", "/scan/", "Scan"], ["fund", "/fund/", "Fund"], ["docs", "/docs/", "Docs"]] as const;
  return (
    <header className="sticky top-3 z-40 px-3 sm:px-4">
      <nav className="mx-auto flex h-14 max-w-[1180px] items-center justify-between rounded-full border border-line bg-card/85 pr-2 pl-4 shadow-soft backdrop-blur-md">
        <a href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight"><Logo size={26} /> Tickbox</a>
        <div className="flex items-center gap-0.5 sm:gap-1">
          {links.map(([k, href, label]) => (
            <a key={k} href={href} className={`rounded-full px-2.5 py-1.5 text-[13px] sm:px-3 ${active === k ? "bg-soft font-medium text-ink" : "text-mute hover:text-ink"}`}>{label}</a>
          ))}
          <a href="https://x.com/tickboxcloud" aria-label="X" className="ml-1 hidden rounded-full p-2 text-mute hover:text-ink sm:block"><IconX className="size-4" /></a>
        </div>
      </nav>
    </header>
  );
}

export function Clock() {
  const [t, setT] = useState("00:00.000");
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const loop = () => {
      const ms = performance.now() - t0, s = Math.floor(ms / 1000);
      setT(`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}.${String(Math.floor(ms % 1000)).padStart(3, "0")}`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span className="font-mono tabular-nums">{t}</span>;
}

export function Footer() {
  const cols: [string, [string, string][]][] = [
    ["Product", [["Playground", "/play/"], ["Scan", "/scan/"], ["Fund account", "/fund/"], ["Pricing", "/#pricing"]]],
    ["Developers", [["Docs", "/docs/"], ["MCP server", "/docs/#mcp"], ["npm", "https://www.npmjs.com/package/tickbox"], ["GitHub", "https://github.com/jmsjhn12-commits/tickbox"]]],
    ["Token", [["$TICK on Pons", process.env.NEXT_PUBLIC_PONS_URL || "https://ponsfamily.com/launchpad"], ["Robinhood Chain", "https://robin.etherscan.io"], ["X", "https://x.com/tickboxcloud"]]],
  ];
  return (
    <footer className="shell pb-8">
      <div className="panel px-6 py-10 sm:px-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 text-[15px] font-semibold"><Logo size={26} /> Tickbox</div>
            <p className="mt-3 max-w-[280px] text-[14px] leading-relaxed text-mute">Compute measured by the second. Paid in USDG, proven by signed receipts.</p>
          </div>
          {cols.map(([h, items]) => (
            <div key={h}>
              <div className="text-[13px] font-semibold">{h}</div>
              <ul className="mt-3 space-y-2">
                {items.map(([l, href]) => <li key={l}><a href={href} className="text-[13px] text-mute hover:text-ink">{l}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-[12px] text-mute sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Tickbox. Open source under the MIT license.</span>
          <span className="flex items-center gap-4">
            <Clock />
            <a href="https://x.com/tickboxcloud" aria-label="X" className="hover:text-ink"><IconX className="size-4" /></a>
            <a href="https://github.com/jmsjhn12-commits/tickbox" aria-label="GitHub" className="hover:text-ink"><IconGitHub className="size-4" /></a>
          </span>
        </div>
      </div>
    </footer>
  );
}
