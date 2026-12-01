"use client";
// ~1.9 s boot screen: a dark console that counts 000 → 100 while the node "boots" (sandbox, key, meter, chain),
// then splits open top/bottom like a lid, revealing the page.
// The overlay is in the server HTML so nothing flashes before it; a CSS failsafe removes it if scripts never run.
import { useEffect, useRef, useState } from "react";
import { finishIntro, gsap, reduced, stage } from "@/lib/motion";

const LINES = ["sealing sandbox", "loading ed25519 key", "arming per-second meter", "linking Robinhood Chain"];

export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced()) { finishIntro(); setGone(true); return; }
    window.scrollTo(0, 0);
    stage.lenis?.stop();
    const q = gsap.utils.selector(el);
    const n = { v: 0 };
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.set(el, { animation: "none" })
      .from(q(".i-logo"), { y: 14, opacity: 0, duration: 0.45 }, 0)
      .fromTo(q(".i-tick"), { strokeDashoffset: 34 }, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, 0.25)
      .to(n, { v: 100, duration: 1.25, ease: "power2.inOut", onUpdate: () => { if (pct.current) pct.current.textContent = String(Math.round(n.v)).padStart(3, "0"); } }, 0.1)
      .fromTo(q(".i-bar"), { scaleX: 0 }, { scaleX: 1, duration: 1.25, ease: "power2.inOut" }, 0.1)
      .from(q(".i-line"), { opacity: 0, x: -10, duration: 0.25, stagger: 0.24 }, 0.25)
      .to(q(".i-ok"), { opacity: 1, scale: 1, duration: 0.2, stagger: 0.24, ease: "back.out(3)" }, 0.45)
      .add(() => { finishIntro(); stage.lenis?.start(); }, 1.45)
      .to(q(".i-content"), { opacity: 0, scale: 0.96, duration: 0.3, ease: "power2.in" }, 1.45)
      .to(q(".i-top"), { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, 1.55)
      .to(q(".i-bot"), { yPercent: 100, duration: 0.7, ease: "power4.inOut" }, 1.55)
      .fromTo(q(".i-seam"), { opacity: 0, scaleX: 0.2 }, { opacity: 1, scaleX: 1, duration: 0.2, ease: "power2.out" }, 1.4)
      .to(q(".i-seam"), { scaleX: 0, opacity: 0, duration: 0.4 }, 1.6)
      .add(() => setGone(true));
    return () => { tl.kill(); stage.lenis?.start(); finishIntro(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="intro-overlay fixed inset-0 z-[100]" aria-hidden>
      <div className="i-top absolute inset-x-0 top-0 h-1/2 bg-[#0c0c0c]" />
      <div className="i-bot absolute inset-x-0 bottom-0 h-1/2 bg-[#0c0c0c]" />
      <div className="i-seam absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" style={{ opacity: 0 }} />
      <div className="pointer-events-none absolute inset-0 opacity-[.07] [background-image:radial-gradient(#fff_1px,transparent_1.2px)] [background-size:24px_24px]" />
      <div className="i-content absolute inset-0 grid place-items-center px-6 text-white">
        <div className="w-full max-w-[360px]">
          <div className="i-logo flex items-center gap-3">
            <svg viewBox="0 0 100 100" className="size-11" fill="none">
              <polygon points="50,14 80,31 50,48 20,31" fill="#f4f4f4" stroke="#0c0c0c" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="20,31 50,48 50,86 20,69" fill="#bdbdbd" stroke="#0c0c0c" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="50,48 80,31 80,69 50,86" fill="#2b2b2b" stroke="#f4f4f4" strokeOpacity=".35" strokeWidth="1.4" strokeLinejoin="round" />
              <path className="i-tick" d="M56 63.6 L62.6 68.2 L74.6 44.7" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="34" strokeDashoffset="34" />
            </svg>
            <div>
              <div className="text-[17px] font-semibold tracking-tight">Tickbox</div>
              <div className="font-mono text-[10.5px] tracking-[0.18em] text-white/45 uppercase">node boot · per-second compute</div>
            </div>
          </div>
          <div className="mt-9 flex items-end justify-between">
            <span ref={pct} className="font-mono text-[76px] leading-[0.8] font-medium tracking-[-0.05em] tabular-nums">000</span>
            <span className="mb-1 font-mono text-[12px] text-white/45">%</span>
          </div>
          <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-white/10">
            <div className="i-bar h-full origin-left rounded-full bg-white" style={{ transform: "scaleX(0)" }} />
          </div>
          <ul className="mt-6 space-y-2 font-mono text-[12px]">
            {LINES.map((l) => (
              <li key={l} className="i-line flex items-center justify-between text-white/65">
                <span><span className="text-white/30">›</span> {l}</span>
                <span className="i-ok text-[#5ee0a0]" style={{ opacity: 0, transform: "scale(.4)" }}>✓</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
