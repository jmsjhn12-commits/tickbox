"use client";
import Backdrop from "@/components/Backdrop";
// "How it works": the agent robot hands code to the sealed box, the box meters seconds, the refund comes back
// and a signed receipt prints. One loop every ~9 s, driven by a single clock so the steps stay in sync.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Mood } from "@/components/Robot3D";
const Robot = dynamic(() => import("@/components/Robot3D").then((m) => m.Robot), { ssr: false, loading: () => <div style={{ width: 240, height: 276 }} /> });
import { Split } from "@/components/motion/primitives";
import { reduced } from "@/lib/motion";

const LOOP = 9000;
const PHASES = [
  { key: "open", at: 0, title: "Open", body: "Budget of 0.02 USDG is held from your balance." },
  { key: "run", at: 1400, title: "Run", body: "Code goes in, output streams back. Every second is metered." },
  { key: "stop", at: 5200, title: "Stop", body: "The node keeps what the seconds cost and refunds the rest." },
  { key: "receipt", at: 6400, title: "Receipt", body: "An ed25519 receipt is signed and queued for the chain." },
] as const;
const RATE = 0.0004, BUDGET = 0.02;

export function Flow() {
  const [t, setT] = useState(0);
  const [on, setOn] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reduced()) { setT(7000); return; }
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.2 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!on) return;
    const t0 = performance.now() - t;
    let raf = 0;
    const loop = () => { setT((performance.now() - t0) % LOOP); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  const phase = [...PHASES].reverse().find((p) => t >= p.at)!.key;
  const idx = PHASES.findIndex((p) => p.key === phase);
  const runMs = Math.max(0, Math.min(t, PHASES[2].at) - PHASES[1].at);
  const secs = phase === "open" ? 0 : Math.ceil(runMs / 1000);
  const paid = secs * RATE, refund = BUDGET - paid;
  const mood: Mood = phase === "run" ? "work" : phase === "receipt" ? "happy" : "idle";
  const ss = String(secs).padStart(2, "0");

  return (
    <section ref={box} id="how" className="shell mt-6 scroll-mt-24">
      <div className="panel overflow-hidden px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={0} />
        <div className="dots pointer-events-none absolute inset-0 opacity-50" />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="eyebrow">How it works</div>
            <Split lines={["Your agent opens a box,", "the clock starts ticking."]} className="h-section mt-4" />
          </div>
          <p className="max-w-[340px] text-[15px] leading-relaxed text-mute">One session from start to finish, at the real rate: 0.0004 USDG for every started second.</p>
        </div>

        {/* stage */}
        <div className="relative mt-12 grid items-center gap-8 lg:grid-cols-[1fr_1.1fr_1fr]">
          {/* agent */}
          <div className="relative flex flex-col items-center">
            <div className={`absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border border-line bg-card px-3 py-1 font-mono text-[11px] shadow-soft transition-all duration-500 ${phase === "open" ? "opacity-100" : "translate-y-2 opacity-0"}`}>hold 0.02 USDG</div>
            <div className={`absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ok px-3 py-1 font-mono text-[11px] text-white shadow-soft transition-all duration-500 ${phase === "stop" || phase === "receipt" ? "opacity-100" : "-translate-y-2 opacity-0"}`}>+{refund.toFixed(4)} back</div>
            <Robot mood={mood} size={230} chest={phase === "run" ? `00:${ss}` : phase === "receipt" ? "✓ paid" : "agent"} />
            <div className="mt-2 font-mono text-[11px] tracking-[0.14em] text-mute uppercase">your agent · key 0x29d5…75db</div>
          </div>

          {/* the box, with packets flying in from the agent */}
          <div className="relative">
            <svg aria-hidden className="pointer-events-none absolute top-1/2 -left-[16%] hidden h-4 w-[24%] -translate-y-1/2 lg:block" viewBox="0 0 100 10" preserveAspectRatio="none">
              <line x1="0" y1="5" x2="100" y2="5" stroke="#111" strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="5 7" className={phase === "run" ? "dash-move" : ""} vectorEffect="non-scaling-stroke" />
            </svg>
            <div aria-hidden className={`pointer-events-none absolute top-1/2 -left-[16%] hidden w-[24%] -translate-y-1/2 lg:block ${phase === "run" ? "" : "invisible"}`}>
              {["print(6*7)", "import csv", "ls /work"].map((c, i) => (
                <span key={c} className="packet absolute top-0 left-0 -translate-y-1/2 rounded-md bg-ink px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-white shadow-soft"
                  style={{ animationDelay: `${i * 0.43}s`, ["--to" as string]: "120px" }}>{c}</span>
              ))}
            </div>
            <div className={`clay-dark relative mx-auto aspect-square w-full max-w-[300px] rounded-[34px] p-6 text-white transition-transform duration-500 ${phase === "run" ? "scale-[1.02]" : ""}`}>
              <div className="flex items-center justify-between font-mono text-[11px] text-white/55">
                <span>sealed box · python</span>
                <span className="flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${phase === "run" ? "animate-pulse bg-ok" : "bg-white/30"}`} />{phase === "run" ? "running" : phase === "open" ? "starting" : "closed"}</span>
              </div>
              <div className="mt-8 text-center">
                <div className="font-mono text-[64px] leading-none font-medium tracking-[-0.04em] tabular-nums">{ss}<span className="text-[22px] text-white/50">s</span></div>
                <div className="mt-3 font-mono text-[13px] text-white/70 tabular-nums">{paid.toFixed(4)} USDG</div>
              </div>
              <div className="absolute inset-x-6 bottom-6">
                <div className="flex gap-1">
                  {Array.from({ length: 12 }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < secs * 3 ? "bg-white" : "bg-white/12"}`} />)}
                </div>
                <div className="mt-2 flex justify-between font-mono text-[10px] text-white/40"><span>no network</span><span>150 MB · 0.5 core</span></div>
              </div>
            </div>
          </div>

          {/* receipt printing out */}
          <div className="relative flex min-h-[280px] items-center justify-center">
            <div className={`card relative w-full max-w-[280px] p-5 transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)] ${phase === "receipt" ? "translate-y-0 rotate-[-2deg] opacity-100" : "translate-y-8 rotate-0 opacity-0"}`}>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-[0.14em] text-mute uppercase">Receipt · v1</span>
                <span className="grid size-7 place-items-center rounded-full bg-ok text-[12px] text-white shadow-soft">✓</span>
              </div>
              <dl className="mt-4 space-y-2 font-mono text-[12px]">
                {[["session", "0x7c9b…410e"], ["worker", "python"], ["seconds", String(secs)], ["paid", paid.toFixed(6)], ["refund", refund.toFixed(6)], ["status", "completed"]].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-dashed border-line pb-1.5"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <div className="mt-3 truncate font-mono text-[10px] text-faint">sig 5d0e35c3e8…817f · node 0xe8e3…14a4</div>
            </div>
            <div className={`absolute font-mono text-[12px] text-faint transition-opacity ${phase === "receipt" ? "opacity-0 duration-150" : "opacity-100 delay-500 duration-500"}`}>receipt prints here…</div>
          </div>
        </div>

        {/* step tracker */}
        <ol className="relative mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PHASES.map((p, i) => (
            <li key={p.key} className={`rounded-[18px] border p-4 transition-all duration-500 ${i === idx ? "border-ink bg-ink text-white shadow-lift" : i < idx ? "border-line bg-card" : "border-line bg-card/60"}`}>
              <div className="flex items-center gap-2">
                <span className={`grid size-6 place-items-center rounded-full font-mono text-[11px] ${i === idx ? "bg-white text-ink" : i < idx ? "bg-ink text-white" : "bg-soft text-mute"}`}>{i < idx ? "✓" : i + 1}</span>
                <span className="text-[15px] font-semibold">{p.title}</span>
              </div>
              <p className={`mt-2 text-[13px] leading-relaxed ${i === idx ? "text-white/70" : "text-mute"}`}>{p.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
