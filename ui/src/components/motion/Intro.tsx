"use client";
// ≤1.4 s intro: the cube's three faces slide together, the white tick draws on the dark face,
// a line sweeps under it with a running clock, then the curtain lifts.
// The overlay is in the server HTML so nothing flashes before it; a CSS failsafe removes it if scripts never run.
import { useEffect, useRef, useState } from "react";
import { finishIntro, gsap, reduced, stage } from "@/lib/motion";

export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced()) { finishIntro(); setGone(true); return; }
    window.scrollTo(0, 0);
    stage.lenis?.stop();
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const ms = performance.now() - t0;
      if (clock.current) clock.current.textContent = `00:${String(Math.floor(ms / 1000)).padStart(2, "0")}.${String(Math.floor(ms % 1000)).padStart(3, "0")}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.set(el, { animation: "none" })
      .from(q(".f-top"), { y: -26, opacity: 0, duration: 0.5 }, 0)
      .from(q(".f-left"), { x: -22, y: 12, opacity: 0, duration: 0.5 }, 0.08)
      .from(q(".f-right"), { x: 22, y: 12, opacity: 0, duration: 0.5 }, 0.16)
      .fromTo(q(".f-tick"), { strokeDashoffset: 34 }, { strokeDashoffset: 0, duration: 0.38, ease: "power2.out" }, 0.55)
      .fromTo(q(".i-line"), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power2.inOut" }, 0.1)
      .add(() => { cancelAnimationFrame(raf); finishIntro(); stage.lenis?.start(); }, 1.0)
      .to(q(".i-mark"), { y: -24, opacity: 0, duration: 0.35, ease: "power2.in" }, 1.0)
      .to(el, { yPercent: -100, duration: 0.55, ease: "power4.inOut" }, 1.05)
      .add(() => setGone(true));
    return () => { tl.kill(); cancelAnimationFrame(raf); stage.lenis?.start(); finishIntro(); };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="intro-overlay fixed inset-0 z-[100] grid place-items-center bg-page" aria-hidden>
      <div className="i-mark flex flex-col items-center">
        <svg viewBox="0 0 100 100" className="size-[92px]" fill="none">
          <defs>
            <linearGradient id="it" x1="20" y1="14" x2="80" y2="48" gradientUnits="userSpaceOnUse"><stop stopColor="#FFFFFF" /><stop offset="1" stopColor="#E9E9E9" /></linearGradient>
            <linearGradient id="il" x1="20" y1="31" x2="50" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor="#D4D4D4" /><stop offset="1" stopColor="#B5B5B5" /></linearGradient>
            <linearGradient id="ir" x1="50" y1="31" x2="80" y2="86" gradientUnits="userSpaceOnUse"><stop stopColor="#2A2A2A" /><stop offset="1" stopColor="#0E0E0E" /></linearGradient>
          </defs>
          <g className="f-top">
            <polygon points="50,14 80,31 50,48 20,31" fill="url(#it)" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M24.5 31 L50 16.4 L75.5 31" stroke="#FFFFFF" strokeOpacity=".8" strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <polygon className="f-left" points="20,31 50,48 50,86 20,69" fill="url(#il)" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon className="f-right" points="50,48 80,31 80,69 50,86" fill="url(#ir)" stroke="#111111" strokeWidth="1.6" strokeLinejoin="round" />
          <path className="f-tick" d="M56 63.6 L62.6 68.2 L74.6 44.7" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="34" strokeDashoffset="34" />
        </svg>
        <div className="relative mt-6 h-px w-44 overflow-hidden bg-line">
          <div className="i-line absolute inset-0 origin-left bg-ink" style={{ transform: "scaleX(0)" }} />
        </div>
        <span ref={clock} className="mt-4 font-mono text-[12px] tracking-[0.2em] text-mute tabular-nums">00:00.000</span>
        <span className="mt-1.5 text-[10.5px] font-medium tracking-[0.34em] text-faint uppercase">Tickbox</span>
      </div>
    </div>
  );
}
