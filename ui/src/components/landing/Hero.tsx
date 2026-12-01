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
import ParticleField from "@/components/ParticleField";

const Cube3D = dynamic(() => import("@/components/Cube3D"), { ssr: false, loading: () => <div className="size-full" /> });

export const SECTIONS = [["top", "Overview"], ["how", "How it works"], ["principles", "Principles"], ["focus", "Focus"], ["usecases", "Use cases"], ["stack", "Stack"], ["pricing", "Pricing"], ["compare", "Compare"],
  ["spec", "Specification"], ["start", "Start"], ["live", "Live"], ["faq", "FAQ"]] as const;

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

  const links: [string, string, boolean][] = [["docs", "Docs", false], ["pricing", "Pricing", true], ["live", "Live", true], ["faq", "FAQ", true]];
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-2 sm:px-3">
      <nav className={`mx-auto flex items-center justify-between rounded-full border pr-2 pl-4 transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${scrolled ? "h-12 max-w-[1040px] border-line bg-card/70 shadow-lift backdrop-blur-xl" : "h-14 max-w-full border-transparent bg-card/90 shadow-soft backdrop-blur-sm"}`}>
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
          <a href="#start" className="btn-dark h-11 px-5 lg:h-10">Start</a>
          <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-full border border-line bg-card text-ink transition hover:bg-soft active:scale-95 lg:hidden">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </nav>
      <div id="mobile-menu" className={`mx-auto mt-2 grid max-w-full origin-top gap-1 rounded-[20px] border border-line bg-card/95 p-3 shadow-lift backdrop-blur-xl transition-all duration-300 lg:hidden ${open ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}>
        {links.map(([id, l, anchor]) => <a key={id} href={anchor ? `#${id}` : `/${id}/`} onClick={() => setOpen(false)} className={`flex min-h-11 items-center rounded-full px-4 text-[15px] transition-colors hover:bg-soft hover:text-ink ${active === id ? "bg-soft text-ink" : "text-mute"}`}>{l}</a>)}
        <div className="mt-1 flex gap-2 border-t border-line px-1 pt-3">
          <a href={SITE.github} className="btn-light h-11 flex-1"><IconGitHub className="size-4" />GitHub</a>
          <a href={SITE.x} className="btn-light h-11 flex-1"><IconX className="size-4" />X</a>
        </div>
      </div>
    </header>
  );
}

function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => { const h = document.documentElement.scrollHeight - innerHeight; setP(h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0); };
    on(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);
  return p;
}

// Full-bleed layout: a hairline scroll-progress bar along the top edge and the section dots floating on the right.
export function SideDots() {
  const active = useActiveSection();
  const p = useScrollProgress();
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
        <div className="h-full origin-left bg-ink" style={{ transform: `scaleX(${p})` }} />
      </div>
      <nav aria-label="Sections" className="fixed top-1/2 right-5 z-40 hidden -translate-y-1/2 flex-col items-center gap-2.5 rounded-full border border-line bg-card/80 px-2 py-3 shadow-soft backdrop-blur-md xl:flex">
        {SECTIONS.map(([id, label]) => (
          <button key={id} type="button" aria-label={label} title={label} onClick={() => scrollToHash(`#${id}`)}
            className={`w-1.5 rounded-full transition-all duration-500 ${active === id ? "h-6 bg-ink" : "h-1.5 bg-faint/60 hover:bg-mute"}`} />
        ))}
      </nav>
    </>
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
        {receipt ? <button type="button" onClick={restart} className="btn-light h-11 px-4 text-[13px] lg:h-9">Start again</button>
          : <button type="button" onClick={end} className="btn-dark h-11 px-4 text-[13px] lg:h-9">Stop meter &amp; sign receipt</button>}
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
      {!receipt && <p className="mt-3 max-w-[420px] text-[13px] leading-relaxed text-mute">The meter counts every second you stay, at the same rate a box is billed. Stop it and your browser signs a receipt for it.</p>}
      <p className="mt-1.5 font-mono text-[11.5px] text-mute">Demo — no funds are charged.</p>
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
        <div className="dots pointer-events-none absolute inset-0 opacity-40" />
        <ParticleField className="absolute inset-0 size-full" />
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[620px] rounded-full bg-[radial-gradient(closest-side,#e9e9e9,transparent)]" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <div data-hero-copy>
            <a data-hero-fade href="/play/" className="chip transition-[color,box-shadow] hover:text-ink hover:shadow-soft">
              <LiveDot /> {stats && stats.sessions >= SITE.statsThreshold ? <><CountUp value={stats.sessions} /> sessions metered</> : <>Public node</>} <span className="text-faint">·</span> start in your browser →
            </a>
            <Split as="h1" hero lines={["Compute by", "the ~second."]} className="h-display mt-6" />
            <p data-hero-fade className="mt-6 max-w-[500px] text-[17px] leading-relaxed text-mute">
              A sealed Linux sandbox your agent rents one second at a time. Paid in USDG on Robinhood Chain, refunded for every second it did not use, and closed with a receipt anyone can check.
            </p>
            <div data-hero-fade className="mt-8 flex flex-wrap gap-2">
              <a href="#start" className="btn-dark h-11 px-6">Start</a>
              <a href="/play/" className="btn-light h-11 px-6">Start in browser</a>
            </div>
            <VisitMeter />
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[560px]">
            {/* behind the cube: a wireframe tunnel (rings shrinking to a vanishing point) and a soft halo */}
            <svg aria-hidden viewBox="-100 -100 200 200" className="pointer-events-none absolute -inset-[18%] size-[136%]" style={{ animation: "spin-slow 140s linear infinite" }}>
              <g fill="none" stroke="#111" strokeWidth="0.25" vectorEffect="non-scaling-stroke">
                {[96, 80, 66, 54, 44, 36, 29, 23, 18].map((r, i) => (
                  <ellipse key={r} cx={0} cy={-i * 2.2} rx={r} ry={r * 0.92} strokeOpacity={0.05 + i * 0.012} />
                ))}
                {Array.from({ length: 16 }, (_, i) => {
                  const a2 = (i / 16) * Math.PI * 2;
                  const n = (v: number) => v.toFixed(2);
                  return <path key={i} d={`M${n(Math.cos(a2) * 18)} ${n(Math.sin(a2) * 16.5 - 17.6)} Q${n(Math.cos(a2 + 0.25) * 60)} ${n(Math.sin(a2 + 0.25) * 55 - 6)} ${n(Math.cos(a2 + 0.35) * 96)} ${n(Math.sin(a2 + 0.35) * 88)}`} strokeOpacity={0.07} />;
                })}
              </g>
            </svg>
            <div aria-hidden className="pointer-events-none absolute inset-[22%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,0))]" />
            <div data-hero-cube className="relative size-full"><Cube3D still={still} /></div>
            {/* floating chips */}
            <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
              <span className="float-a absolute top-[9%] left-[2%] flex items-center gap-2 rounded-full border border-line bg-card/90 px-3 py-1.5 font-mono text-[11.5px] shadow-lift backdrop-blur">
                <span className="size-1.5 rounded-full bg-ok" />+0.0004 USDG / s
              </span>
              <span className="float-b absolute top-[22%] right-[0%] flex items-center gap-2 rounded-[14px] bg-ink px-3 py-2 text-white shadow-lift">
                <span className="grid size-5 place-items-center rounded-full bg-white/15 text-[10px]">✓</span>
                <span className="leading-tight"><span className="block text-[11.5px] font-medium">Receipt signed</span><span className="block font-mono text-[10px] text-white/55">ed25519 · 0x7c9b…410e</span></span>
              </span>
              <span className="float-c absolute bottom-[14%] left-[0%] rounded-[14px] border border-line bg-card/90 px-3 py-2 shadow-lift backdrop-blur">
                <span className="block font-mono text-[10px] tracking-[0.12em] text-mute uppercase">Sandbox</span>
                <span className="block text-[12px] font-medium">no network · 150 MB · 0.5 core</span>
              </span>
              <span className="float-a absolute right-[6%] bottom-[8%] flex items-center gap-1.5 rounded-full border border-line bg-card/90 px-3 py-1.5 font-mono text-[11px] text-mute shadow-lift backdrop-blur" style={{ animationDelay: "-2s" }}>
                refund <span className="text-ink">0.0196</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
