"use client";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Copy, IconGitHub, IconX, LiveDot, Logo, useStats } from "@/components/ui";
import { Split, CountUp } from "@/components/motion/primitives";
import { SITE } from "@/lib/site";
import { newKey } from "@/lib/crypto";
import { signVisit, verifyReceipt, fromMicro, type Receipt } from "@/lib/receipt";
import { short } from "@/lib/api";
import { reduced, scrollToHash } from "@/lib/motion";

const Cube3D = dynamic(() => import("@/components/Cube3D"), { ssr: false, loading: () => <div className="size-full" /> });

export const SECTIONS = [["top", "Overview"], ["principles", "Principles"], ["focus", "Focus"], ["stack", "Stack"], ["spec", "Specification"], ["start", "Start"], ["live", "Live"]] as const;

function useActiveSection() {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const ids = SECTIONS.map(([id]) => id);
    const onScroll = () => {
      const y = window.innerHeight * 0.45;
      let cur = "top";
      for (const id of ids) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= y) cur = id; }
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return active;
}

export function LandingNav() {
  const active = useActiveSection();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useLayoutEffect(() => {
    const b = bar.current, p = pill.current; if (!b || !p) return;
    const a = b.querySelector<HTMLElement>(`[data-nav="${active}"]`);
    if (!a) { p.style.opacity = "0"; return; }
    p.style.opacity = "1";
    p.style.transform = `translateX(${a.offsetLeft}px)`;
    p.style.width = `${a.offsetWidth}px`;
  }, [active, scrolled]);

  const links: [string, string, boolean][] = [["principles", "Principles", true], ["focus", "Focus", true], ["stack", "Stack", true], ["spec", "Specification", true],
    ["play", "Play", false], ["live", "Live", true], ["scan", "Scan", false], ["docs", "Docs", false]];
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:px-4">
      <nav className={`mx-auto flex items-center justify-between rounded-full border pr-2 pl-4 transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${scrolled ? "h-12 max-w-[1040px] border-line bg-card/70 shadow-lift backdrop-blur-xl" : "h-14 max-w-[1180px] border-transparent bg-card/90 shadow-soft backdrop-blur-sm"}`}>
        <a href="#top" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight"><Logo size={26} /> Tickbox</a>
        <div ref={bar} className="relative hidden items-center lg:flex">
          <span ref={pill} className="absolute top-0 left-0 h-full rounded-full bg-soft transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ opacity: 0 }} />
          {links.map(([id, l, anchor]) => (
            <a key={id} data-nav={anchor ? id : undefined} href={anchor ? `#${id}` : `/${id}/`}
              className={`relative rounded-full px-3 py-1.5 text-[13px] transition-colors ${active === id ? "font-medium text-ink" : "text-mute hover:text-ink"}`}>{l}</a>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <a href={SITE.x} aria-label="X" className="hidden rounded-full p-2 text-mute transition hover:scale-110 hover:text-ink sm:block"><IconX className="size-4" /></a>
          <a href={SITE.github} aria-label="GitHub" className="hidden rounded-full p-2 text-mute transition hover:scale-110 hover:text-ink sm:block"><IconGitHub className="size-4" /></a>
          <a href="#start" className={`btn-dark px-4 ${scrolled ? "h-9" : "h-10"}`}>Start</a>
          <button type="button" aria-label="Menu" onClick={() => setOpen((o) => !o)} className={`btn-light px-4 lg:hidden ${scrolled ? "h-9" : "h-10"}`}>{open ? "Close" : "Menu"}</button>
        </div>
      </nav>
      <div className={`mx-auto mt-2 grid max-w-[1180px] origin-top gap-1 rounded-[20px] border border-line bg-card/95 p-3 shadow-lift backdrop-blur-xl transition-all duration-300 lg:hidden ${open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}>
        {links.map(([id, l, anchor]) => <a key={id} href={anchor ? `#${id}` : `/${id}/`} onClick={() => setOpen(false)} className={`rounded-full px-3 py-2 text-[14px] ${active === id ? "bg-soft text-ink" : "text-mute"}`}>{l}</a>)}
      </div>
    </header>
  );
}

export function SideDots() {
  const active = useActiveSection();
  return (
    <div className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-center gap-2.5 rounded-full border border-line bg-card/70 px-2 py-3 shadow-soft backdrop-blur-md xl:flex">
      {SECTIONS.map(([id, label]) => (
        <button key={id} type="button" aria-label={label} title={label} onClick={() => scrollToHash(`#${id}`)}
          className={`w-1.5 rounded-full transition-all duration-500 ${active === id ? "h-6 bg-ink" : "h-1.5 bg-faint/60 hover:bg-mute"}`} />
      ))}
    </div>
  );
}

const hms = (s: number) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");

function VisitMeter() {
  const t0 = useRef(Date.now());
  const [sec, setSec] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const usdgRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (receipt) return;
    let raf = 0;
    const loop = () => {
      const ms = Date.now() - t0.current;
      setSec(Math.floor(ms / 1000));
      if (usdgRef.current) usdgRef.current.textContent = (ms / 1000 * 0.0004).toFixed(4);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [receipt]);
  const end = () => setReceipt(signVisit(newKey(), Math.max(1, Math.ceil((Date.now() - t0.current) / 1000)), t0.current));
  const restart = () => { t0.current = Date.now(); setSec(0); setReceipt(null); };
  const v = receipt ? verifyReceipt(receipt) : null;

  return (
    <div data-hero-fade className="mt-8">
      <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[22px] border border-line bg-card/90 py-1.5 pr-1.5 pl-4 shadow-soft backdrop-blur">
        <span className="flex items-center gap-2 text-[13px] text-mute"><LiveDot on={!receipt} /> Your visit, metered</span>
        <span className="font-mono text-[15px] tabular-nums">{hms(receipt ? receipt.seconds : sec)}</span>
        <span className="font-mono text-[15px] tabular-nums"><span ref={usdgRef}>{receipt ? fromMicro(BigInt(receipt.seconds) * 400n, 4) : "0.0000"}</span><span className="ml-1 text-[11px] text-mute">USDG</span></span>
        {receipt ? <button type="button" onClick={restart} className="btn-light h-9 px-4 text-[13px]">Start again</button>
          : <button type="button" onClick={end} className="btn-dark h-9 px-4 text-[13px]">End session</button>}
      </div>
      <div className={`grid transition-all duration-500 ease-out ${receipt ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          {receipt && v && (
            <div className="max-w-[460px] rounded-[16px] border border-line bg-card p-4 text-[12px] shadow-soft">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">Visit receipt</span>
                <span className={`tick-pop font-mono ${v.ok ? "text-ok" : "text-bad"}`}>{v.ok ? "✓ signature valid" : "✗ invalid"}</span>
              </div>
              <dl className="mt-2 grid grid-cols-[90px_1fr] gap-y-1 font-mono text-mute">
                <dt>session</dt><dd className="text-ink">{short(receipt.session, 8, 6)}</dd>
                <dt>seconds</dt><dd className="text-ink">{receipt.seconds}</dd>
                <dt>paid</dt><dd className="text-ink">{receipt.paid}</dd>
                <dt>settlement</dt><dd className="text-ink">visit (no money moved)</dd>
                <dt>signed by</dt><dd className="text-ink">{short(receipt.node.id, 8, 6)}</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
      {!receipt && <p className="mt-3 max-w-[420px] text-[13px] leading-relaxed text-mute">The cube turns one layer for every second you stay. End the session and your browser signs a receipt for it.</p>}
    </div>
  );
}

function CaChip() {
  if (!SITE.tokenCa) return null;
  return (
    <div data-hero-fade className="mt-5 inline-flex items-center gap-3 rounded-full border border-line bg-card py-1.5 pr-1.5 pl-4 text-[13px] shadow-soft">
      <span className="font-semibold">${SITE.ticker}</span>
      <span className="font-mono text-mute">{short(SITE.tokenCa)}</span>
      <Copy text={SITE.tokenCa} label="Copy CA" className="btn-light h-8 px-3 text-[12px]" />
      {SITE.pons && <a href={SITE.pons} className="btn-dark h-8 px-3 text-[12px]">Pons</a>}
    </div>
  );
}

export function Hero() {
  const { stats } = useStats(15_000);
  const [still, setStill] = useState(false);
  useEffect(() => { setStill(reduced()); }, []);
  return (
    <section id="top" className="shell pt-[84px]">
      <div className="panel relative overflow-hidden px-5 pt-14 pb-12 sm:px-12 lg:min-h-[640px] lg:pt-20">
        <div className="dots pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[620px] rounded-full bg-[radial-gradient(closest-side,#e9e9e9,transparent)]" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <div data-hero-copy>
            <a data-hero-fade href="/play/" className="chip transition-[color,box-shadow] hover:text-ink hover:shadow-soft">
              <LiveDot /> {stats ? <><CountUp value={stats.sessions} /> sessions metered</> : "Live node"} <span className="text-faint">·</span> try it in your browser →
            </a>
            <Split as="h1" hero lines={["Compute by", "the second."]} className="h-display mt-6" />
            <p data-hero-fade className="mt-6 max-w-[500px] text-[17px] leading-relaxed text-mute">
              A sealed Linux sandbox your agent rents one second at a time. Paid in USDG on Robinhood Chain, refunded for every second it did not use, and closed with a receipt anyone can check.
            </p>
            <div data-hero-fade className="mt-8 flex flex-wrap gap-2">
              <a href="#start" className="btn-dark h-11 px-6">Start a session</a>
              <a href="/play/" className="btn-light h-11 px-6">Try in browser</a>
            </div>
            <CaChip />
            <VisitMeter />
          </div>
          <div data-hero-cube className="relative mx-auto aspect-square w-full max-w-[560px]">
            <Cube3D still={still} />
          </div>
        </div>
      </div>
    </section>
  );
}
