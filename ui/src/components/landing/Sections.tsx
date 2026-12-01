"use client";
import Backdrop from "@/components/Backdrop";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, useNode } from "@/components/ui";
import { CountUp, Split, Typewriter } from "@/components/motion/primitives";
import { SITE, SPEC_FALLBACK } from "@/lib/site";
import { gsap, ScrollTrigger, reduced } from "@/lib/motion";

/* ---------- glyphs + clay pieces: one grayscale porcelain family ---------- */
const G = {
  terminal: <path d="M4 6l5 5-5 5M11 17h9" />,
  key: <><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M21 12v2" /></>,
  coin: <><circle cx="12" cy="12" r="8" /><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.5h-3a1.8 1.8 0 0 0 0 3.5h4" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  box: <><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></>,
  shield: <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  chain: <><rect x="2.5" y="8.5" width="10" height="7" rx="3.5" /><rect x="11.5" y="8.5" width="10" height="7" rx="3.5" /></>,
  py: <><path d="M12 3c-3.6 0-4 1.6-4 3v2.2h4.2V9H6.3C4.5 9 3 10.4 3 13s1.3 4 3 4h1.6v-2.4c0-1.6 1.2-2.8 2.8-2.8h3.9c1.4 0 2.6-1.2 2.6-2.6V6c0-1.6-1.4-3-4.9-3z" /><path d="M12 21c3.6 0 4-1.6 4-3v-2.2h-4.2V15h5.9c1.8 0 3.3-1.4 3.3-4" /><circle cx="10" cy="5.6" r=".7" /></>,
  node: <><path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4z" /><path d="M9.5 9v5.5c0 1-1.5 1.3-2 .5M14.5 14.3c.4.6 1.2.9 2 .9 1.2 0 1.8-.6 1.8-1.4 0-1.9-3.6-1-3.6-3 0-.8.7-1.4 1.8-1.4.8 0 1.4.3 1.8.8" /></>,
};
type GName = keyof typeof G;
export function Glyph({ name, className = "size-5" }: { name: GName; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{G[name]}</svg>;
}
export const ClayTile = ({ name, size = 56, dark = false, className = "" }: { name: GName; size?: number; dark?: boolean; className?: string }) => (
  <div className={`${dark ? "clay-dark text-white" : "clay text-ink/80"} relative grid shrink-0 place-items-center rounded-[30%] ${className}`} style={{ width: size, height: size }}>
    <Glyph name={name} className="size-[44%] drop-shadow-[0_1px_0_rgba(255,255,255,.6)]" />
  </div>
);
const Floor = ({ className = "" }: { className?: string }) => <div className={`absolute left-1/2 h-6 -translate-x-1/2 rounded-[50%] bg-black/10 blur-md ${className}`} />;

/* ---------- marquee ---------- */
const STACK: [GName, string][] = [["chain", "Robinhood Chain"], ["coin", "USDG"], ["terminal", "Linux"], ["py", "Python 3.12"], ["node", "Node.js 24"], ["terminal", "POSIX shell"], ["box", "bubblewrap"], ["shield", "seccomp"], ["key", "ed25519"], ["receipt", "MCP"]];
export function Marquee() {
  return (
    <div className="shell mt-6">
      <div data-reveal className="marquee-wrap panel overflow-hidden py-6 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <p className="mb-4 text-center text-[13px] text-mute">Runs on the stack your agents already use</p>
        <div className="flex w-max animate-marquee gap-12 pr-12">
          {[...STACK, ...STACK].map(([g, s], i) => (
            <span key={i} className="flex items-center gap-3 text-[22px] font-semibold tracking-[-0.02em] whitespace-nowrap text-ink/75 transition-colors hover:text-ink">
              <ClayTile name={g} size={38} />{s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- 01 principles ---------- */
export function Principles() {
  const items = [
    ["Nothing leaves the box.", "Each session gets a fresh sandbox: no network, a read-only system, no root. Its folder is wiped the moment it stops."],
    ["Pay for the seconds you use.", "Your budget is held when the session opens. On stop the node keeps what the seconds cost and returns the rest at once."],
    ["Every session ends in proof.", "The node signs a receipt with its own key, and every hour it seals new receipts into a Merkle root anchored on Robinhood Chain. Change one digit and tickbox verify fails."],
  ];
  const lines: [string, string?][] = [
    ["$ npx tickbox run --cloud --worker python --budget 0.02 \\", "text-white/45"], ["    -- python3 -c \"print(6*7)\"", "text-white/45"],
    ["✓ session opened   0x7c9b…410e"], ["  rate 0.0004 USDG/s · budget 0.02 USDG · worker python", "text-white/45"],
    ["42", "text-white"], ["⧗ metered     1s  ██░░░░░░░░░░  0.0004"], ["✓ receipt signed   ~/.tickbox/receipts/0x7c9b….json"], ["✓ settled 0.0004 · refund 0.0196 (ledger)"],
  ];
  return (
    <section id="principles" className="shell mt-6 scroll-mt-24">
      <div className="panel grid gap-12 px-5 py-14 sm:px-12 sm:py-20 lg:grid-cols-[1fr_1.05fr]">
        <Backdrop v={1} />
        <div>
          <div className="eyebrow">Principles</div>
          <Split lines={["Built deliberately,", "billed honestly."]} className="h-section mt-4" />
          <ol data-stagger className="mt-10 space-y-7">
            {items.map(([h, p], i) => (
              <li key={h} className="flex gap-4">
                <span className="clay grid size-10 shrink-0 place-items-center rounded-[13px] font-mono text-[12px] text-ink/80">0{i + 1}</span>
                <p className="text-[15.5px] leading-relaxed text-mute"><span className="font-semibold text-ink">{h}</span> {p}</p>
              </li>
            ))}
          </ol>
        </div>
        <div data-reveal className="tile relative flex flex-col p-3 sm:p-5">
          <div className="flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 text-[12px] text-mute shadow-soft">
            <span className="rounded-full bg-soft px-2 py-0.5 font-mono">python</span>
            <span className="font-mono">budget 0.02</span>
            <span className="ml-auto flex items-center gap-1.5"><span className="size-2 animate-pulse rounded-full bg-ok" /> live</span>
          </div>
          <div className="term mt-3 flex-1 p-5 shadow-lift">
            <div className="mb-3 flex gap-1.5"><span className="size-2.5 rounded-full bg-white/20" /><span className="size-2.5 rounded-full bg-white/20" /><span className="size-2.5 rounded-full bg-white/20" /></div>
            <div data-stagger>{lines.map(([t, c], i) => <div key={i} className={`whitespace-pre-wrap ${c ?? ""} ${i === 2 || i === 4 ? "mt-2" : ""}`}>{t}</div>)}</div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-full border border-line bg-card px-4 py-2 text-[12px] shadow-soft">
            <span className="text-mute">Receipt</span>
            <span className="font-mono text-ok">✓ signature valid · anchored on chain</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 02 focus bento ---------- */
function ArtWorkers() {
  return (
    <div className="relative flex items-end gap-4">
      {([["py", 0, "python 3.12"], ["node", -18, "node 24"], ["terminal", 0, "sh"]] as const).map(([g, y, l]) => (
        <div key={l} className="relative flex flex-col items-center gap-3" style={{ transform: `translateY(${y}px)` }}>
          <ClayTile name={g} size={68} />
          <span className="rounded-full border border-line bg-card px-2.5 py-0.5 font-mono text-[10px] text-mute shadow-soft">{l}</span>
        </div>
      ))}
      <Floor className="-bottom-6 w-64" />
    </div>
  );
}
function ArtKey() {
  return (
    <div className="relative grid size-44 place-items-center">
      <div className="absolute inset-0 rounded-full border border-dashed border-ink/15" />
      <div className="absolute inset-6 rounded-full border border-ink/10" />
      <div className="absolute inset-0 animate-[spin_9s_linear_infinite]"><span className="clay absolute top-0 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full" /></div>
      <div className="absolute inset-6 animate-[spin_14s_linear_infinite_reverse]"><span className="absolute bottom-0 left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-ink" /></div>
      <ClayTile name="key" size={76} dark />
      <span className="absolute -top-2 -right-6 rounded-full bg-ink px-2.5 py-1 font-mono text-[10px] text-white shadow-lift">signed ✓</span>
      <span className="absolute -bottom-1 -left-10 rounded-full border border-line bg-card px-2.5 py-1 font-mono text-[10px] shadow-soft">0x29d5…75db</span>
    </div>
  );
}
function ArtCoins() {
  return (
    <div className="relative flex items-end gap-5">
      {[3, 5, 4].map((n, s) => (
        <div key={s} className="flex flex-col-reverse items-center">
          {Array.from({ length: n }, (_, i) => (
            <div key={i} className="clay -mt-3 h-6 w-16 rounded-[50%] first:mt-0" style={{ zIndex: i }} />
          ))}
        </div>
      ))}
      <div className="clay-dark mb-10 grid size-14 place-items-center rounded-full font-mono text-[11px] font-semibold text-white">USDG</div>
      <Floor className="-bottom-5 w-72" />
    </div>
  );
}
function ArtReceipt() {
  return (
    <div className="relative">
      <div className="w-52 -rotate-3 rounded-t-[14px] border border-line bg-card px-4 pt-4 pb-6 shadow-lift [clip-path:polygon(0_0,100%_0,100%_calc(100%-8px),93%_100%,86%_calc(100%-8px),79%_100%,72%_calc(100%-8px),65%_100%,58%_calc(100%-8px),51%_100%,44%_calc(100%-8px),37%_100%,30%_calc(100%-8px),23%_100%,16%_calc(100%-8px),9%_100%,2%_calc(100%-8px),0_100%)]">
        <div className="font-mono text-[10px] text-mute">RECEIPT · v1</div>
        {[["session", "0x7c9b…410e"], ["worker", "python"], ["seconds", "2"], ["paid", "0.0008"], ["refund", "0.0192"]].map(([k, v]) => (
          <div key={k} className="mt-1.5 flex justify-between font-mono text-[10.5px]"><span className="text-mute">{k}</span><span>{v}</span></div>
        ))}
        <div className="mt-3 h-px bg-line" />
        <div className="mt-2 truncate font-mono text-[9px] text-faint">sig 5d0a91c3e8…b1f2</div>
      </div>
      <span className="absolute -right-6 -bottom-2 grid size-14 rotate-12 place-items-center rounded-full border-2 border-ok/70 bg-card font-mono text-[10px] font-semibold text-ok shadow-soft">✓ OK</span>
    </div>
  );
}
export function Focus() {
  const cards: { t: string; p: string; art: React.ReactNode }[] = [
    { t: "Workers", p: "Python 3.12, Node 24 or a plain POSIX shell. Each session gets 150 MB of memory and half a CPU core.", art: <ArtWorkers /> },
    { t: "Your key is your account", p: "An ed25519 key made on first run: no sign-up, no password. Give every agent its own key: a spend limit, an expiry, revoke anytime.", art: <ArtKey /> },
    { t: "Funded in USDG", p: "Deposit to the Tickbox vault on Robinhood Chain from any wallet. The node credits you after 3 confirmations.", art: <ArtCoins /> },
    { t: "Receipts you keep", p: "Worker, seconds, price and a hash of everything printed. Saved on your machine, checkable offline forever.", art: <ArtReceipt /> },
  ];
  return (
    <section id="focus" className="shell mt-6 scroll-mt-24">
      <div className="panel px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={2} />
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="eyebrow">Focus</div>
            <Split lines={["Everything a session needs.", "Nothing it doesn't."]} className="h-section mt-4" />
          </div>
          <p data-reveal className="max-w-[360px] text-[15px] leading-relaxed text-mute">Four pieces, each doing one job: run the code, prove who asked, take the payment, keep the proof.</p>
        </div>
        <div data-stagger className="mt-12 grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.t} className="card lift group flex flex-col overflow-hidden">
              <div className="tile relative m-2 grid h-64 place-items-center overflow-hidden">
                <div className="dots absolute inset-0 opacity-70" />
                <div className="relative transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:-translate-y-1.5 group-hover:scale-[1.03]">{c.art}</div>
              </div>
              <div className="flex-1 px-6 pt-4 pb-7">
                <h3 className="text-[19px] font-semibold tracking-tight">{c.t}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-mute">{c.p}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 03 stack: pinned scroll-driven carousel ---------- */
const STACK_ITEMS: [GName, string, string, string, string][] = [
  ["py", "Python 3.12", "Worker", "150 MB · 0.5 core", "Scripts, scrapers and data work, in python:3.12-slim."],
  ["node", "Node 24", "Worker", "150 MB · 0.5 core", "JavaScript and TypeScript tooling, nothing to install."],
  ["terminal", "POSIX shell", "Worker", "POSIX sh", "Plain sh for glue, pipes and one-liners."],
  ["box", "bubblewrap", "Isolation", "one per session", "Own namespaces and a private /work, wiped on stop."],
  ["shield", "seccomp", "Isolation", "syscall filter", "Blocks the kernel calls a sandbox could misuse."],
  ["key", "ed25519", "Signing", "requests + receipts", "Every request is signed; every receipt is too."],
  ["coin", "USDG", "Settlement", "0.0004 per second", "Six-decimal integer maths, refunds to the micro-unit."],
  ["chain", "Robinhood Chain", "Chain", "chain id 4663", "Where the vault takes deposits, credited after 3 blocks."],
];
function StackCard({ item, i, active }: { item: (typeof STACK_ITEMS)[number]; i: number; active: boolean }) {
  const [g, name, kind, sub] = item;
  return (
    <div className={`relative flex h-[340px] w-[250px] flex-col rounded-[22px] border p-4 transition-[background-color,border-color,box-shadow] duration-500 ${active ? "border-ink/80 bg-card shadow-lift" : "border-line bg-soft"}`}>
      <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-mute uppercase"><span>0{i + 1}</span><span>{kind}</span></div>
      <div className="relative mx-auto mt-7 grid size-32 place-items-center">
        <div className={`absolute inset-0 rounded-full border border-dashed transition-colors duration-500 ${active ? "border-ink/30" : "border-ink/10"}`} />
        <div className={`absolute inset-4 rounded-full transition-opacity duration-500 ${active ? "bg-[radial-gradient(closest-side,rgba(0,0,0,.08),transparent)] opacity-100" : "opacity-0"}`} />
        <ClayTile name={g} size={72} dark={active} />
      </div>
      <div className="mt-auto text-center">
        <div className="text-[20px] font-semibold tracking-tight">{name}</div>
        <div className="mt-0.5 font-mono text-[11px] text-mute">{sub}</div>
        <div className="mt-3 flex justify-center gap-1">{STACK_ITEMS.map((_, j) => <span key={j} className={`h-1 rounded-full transition-all ${j === i ? "w-4 bg-ink" : "w-1 bg-ink/15"}`} />)}</div>
      </div>
    </div>
  );
}
export function Stack() {
  const section = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"list" | "carousel">("list");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => { setMode("carousel"); return () => setMode("list"); });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (mode !== "carousel" || !stageRef.current || !section.current) return;
    const cards = gsap.utils.toArray<HTMLElement>("[data-card]", stageRef.current);
    const N = cards.length, STEP = 236;
    const layout = (f: number) => {
      const cx = stageRef.current!.clientWidth / 2 - 125;
      cards.forEach((c, i) => {
        const d = i - f, a = Math.min(Math.abs(d), 3.2);
        gsap.set(c, { x: cx + d * STEP, scale: 1.06 - a * 0.13, rotateY: gsap.utils.clamp(-38, 38, -d * 18), z: -a * 70, opacity: Math.max(0, 1 - a * 0.26), zIndex: 20 - Math.round(a * 4) });
      });
    };
    layout(0);
    const o = { f: 0 };
    const tw = gsap.to(o, {
      f: N - 1, ease: "none",
      scrollTrigger: { trigger: section.current, start: "top top", end: () => "+=" + window.innerHeight * 2.6, pin: true, scrub: 0.7, invalidateOnRefresh: true,
        onUpdate: (s) => { if (bar.current) bar.current.style.transform = `scaleX(${s.progress})`; } },
      onUpdate: () => { layout(o.f); setIdx(Math.round(o.f)); },
    });
    const onResize = () => layout(o.f);
    window.addEventListener("resize", onResize);
    ScrollTrigger.sort(); ScrollTrigger.refresh();
    return () => { window.removeEventListener("resize", onResize); tw.scrollTrigger?.kill(); tw.kill(); cards.forEach((c) => gsap.set(c, { clearProps: "all" })); };
  }, [mode]);

  const cur = STACK_ITEMS[idx];
  return (
    <section ref={section} id="stack" className="mt-6 scroll-mt-0">
      <div className={`shell ${mode === "carousel" ? "flex h-[100svh] flex-col justify-center pt-[76px] pb-4" : ""}`}>
        <div className={`panel relative overflow-hidden px-5 sm:px-12 ${mode === "carousel" ? "flex h-full max-h-[860px] flex-col py-8" : "py-14 sm:py-20"}`}>
          <Backdrop v={3} />
          <div className="dots pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="eyebrow">Stack</div>
              <Split lines={["What a session is made of."]} className="h-section mt-4" />
            </div>
            <p className="max-w-[340px] text-[15px] leading-relaxed text-mute">Three workers, two layers of isolation, one signature scheme and one settlement chain. Scroll through them.</p>
          </div>
          {mode === "carousel" ? (
            <>
              <div ref={stageRef} className="relative mt-6 min-h-[360px] flex-1 [perspective:1300px] [transform-style:preserve-3d]">
                <div className="absolute inset-x-0 bottom-6 h-px bg-gradient-to-r from-transparent via-ink/20 to-transparent" />
                {STACK_ITEMS.map((it, i) => (
                  <div key={it[1]} data-card className="absolute top-1/2 left-0 -translate-y-1/2 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
                    <StackCard item={it} i={i} active={i === idx} />
                  </div>
                ))}
              </div>
              <div className="relative flex items-stretch gap-3">
                <div className="flex flex-1 items-center gap-4 rounded-[18px] border border-line bg-card/90 p-4 shadow-soft backdrop-blur sm:max-w-[520px]">
                  <div className="clay grid size-12 shrink-0 place-items-center rounded-[14px] font-mono text-[13px]">0{idx + 1}</div>
                  <div className="min-w-0 flex-1">
                    <div key={cur[1]} className="row-in"><span className="text-[16px] font-semibold">{cur[1]}</span><span className="ml-2 font-mono text-[11px] text-mute uppercase">{cur[2]}</span></div>
                    <div key={cur[1] + "d"} className="row-in truncate text-[13px] text-mute" style={{ animationDelay: "60ms" }}>{cur[4]}</div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-line"><div ref={bar} className="h-full origin-left rounded-full bg-ink" style={{ transform: "scaleX(0)" }} /></div>
                  </div>
                </div>
                <div className="hidden flex-1 grid-cols-4 gap-3 lg:grid">
                  {([["3", "workers"], ["2", "isolation layers"], ["1", "signature scheme"], ["1", "settlement chain"]] as const).map(([n, l]) => (
                    <div key={l} className="flex flex-col justify-between rounded-[18px] border border-line bg-card/90 p-4 shadow-soft backdrop-blur">
                      <span className="font-mono text-[26px] leading-none font-medium tracking-[-0.03em]">{n}</span>
                      <span className="text-[12px] leading-tight text-mute">{l}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div data-stagger className="relative -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:-mx-12 sm:px-12">
              {STACK_ITEMS.map((it, i) => <div key={it[1]} className="snap-center"><StackCard item={it} i={i} active={false} /></div>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- pricing ---------- */
export function Pricing() {
  const plans = [
    { name: "Local", price: "Free", unit: "on your machine", dark: false, feats: ["Same metering and receipts", "settlement: local", "No funds, no account needed", "Great for CI and testing"], cta: ["Read the docs", "/docs/#local"] },
    { name: "Cloud", price: SPEC_FALLBACK.rate, unit: "USDG per second", dark: true, feats: ["Sealed sandbox, no network", "Unused budget refunded at once", "Free trial 0.02 USDG (~50 s)", "Signed receipt, settlement: ledger"], cta: ["Start", "#start"] },
    { name: "Agents · MCP", price: SPEC_FALLBACK.mcpCap, unit: "USDG cap per run", dark: false, feats: ["8 tools for Claude, Cursor & co", "Files in and out of /work", "Spend cap per run, configurable", "Receipts verified for the agent"], cta: ["MCP setup", "/docs/#mcp"] },
  ];
  return (
    <section id="pricing" className="shell mt-6 scroll-mt-24">
      <div className="panel px-5 py-14 sm:px-12 sm:py-20">
        <Backdrop v={0} />
        <div className="text-center">
          <div className="eyebrow">Pricing</div>
          <Split lines={["One rate.", "Billed by the second."]} className="h-section mt-4" />
          <p data-reveal className="mx-auto mt-5 max-w-[520px] text-[15px] leading-relaxed text-mute">No plans to outgrow. Run it free on your own machine, or rent the sealed box and pay only for the seconds it was up.</p>
        </div>
        <div data-stagger className="mx-auto mt-14 grid max-w-[1000px] items-center gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`lift rounded-[22px] p-7 ${p.dark ? "bg-[#0a0a0a] text-white shadow-lift lg:-my-5 lg:py-11" : "card"}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[14px] font-medium ${p.dark ? "text-white/70" : "text-mute"}`}>{p.name}</span>
              </div>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="text-[44px] font-semibold tracking-[-0.04em] tabular-nums">{p.price}</span>
                <span className={`text-[13px] ${p.dark ? "text-white/60" : "text-mute"}`}>{p.unit}</span>
              </div>
              <ul className="mt-6 space-y-3">
                {p.feats.map((f) => <li key={f} className={`flex items-center gap-2.5 text-[14px] ${p.dark ? "text-white/85" : "text-mute"}`}><span className={`grid size-4 place-items-center rounded-full text-[9px] ${p.dark ? "bg-white/15" : "bg-soft text-ink"}`}>✓</span>{f}</li>)}
              </ul>
              <a href={p.cta[1]} className={`mt-8 w-full ${p.dark ? "btn h-11 bg-white text-ink hover:bg-white/90" : "btn-light h-11"}`}>{p.cta[0]}</a>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-10 max-w-[1000px] text-center font-mono text-[12.5px] text-mute">Max {SPEC_FALLBACK.maxBudget} USDG per session (~{SPEC_FALLBACK.maxMinutes} min) · closes after {SPEC_FALLBACK.idle} s idle.</p>
      </div>
    </section>
  );
}

/* ---------- 05 specification: node graph + table ---------- */
const NODES = [
  { id: "key", x: 80, y: 90, r: 26, label: "Your key", sub: "signs every request", dark: false },
  { id: "node", x: 300, y: 170, r: 34, label: "Tickbox node", sub: "runs the sealed box", dark: true },
  { id: "vault", x: 170, y: 330, r: 28, label: "Vault", sub: "USDG on chain 4663", dark: false },
  { id: "rcpt", x: 400, y: 330, r: 18, label: "Receipt", sub: "signed by the node", dark: false },
  { id: "a", x: 190, y: 40, r: 9, label: "", sub: "", dark: false },
  { id: "b", x: 40, y: 230, r: 8, label: "", sub: "", dark: false },
];
const EDGES: [string, string][] = [["key", "node"], ["vault", "node"], ["node", "rcpt"], ["key", "a"], ["a", "node"], ["key", "b"], ["b", "vault"], ["key", "vault"]];
const MAIN_EDGES = new Set(["key-node", "vault-node", "node-rcpt"]);
function NodeGraph() {
  const svg = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  const paths = useMemo(() => EDGES.map(([a, b]) => {
    const A = NODES.find((n) => n.id === a)!, B = NODES.find((n) => n.id === b)!;
    const mx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12, my = (A.y + B.y) / 2 - (B.x - A.x) * 0.12;
    return { key: `${a}-${b}`, d: `M${A.x} ${A.y} Q${mx} ${my} ${B.x} ${B.y}` };
  }), []);
  useEffect(() => {
    const el = svg.current; if (!el) return;
    if (reduced()) { gsap.set(el.querySelectorAll(".edge"), { strokeDashoffset: 0 }); setDrawn(true); return; }
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", once: true }, onComplete: () => setDrawn(true) });
    tl.from(el.querySelectorAll(".gnode"), { scale: 0, transformOrigin: "50% 50%", duration: 0.7, stagger: 0.08, ease: "back.out(1.8)" })
      .to(el.querySelectorAll(".edge"), { strokeDashoffset: 0, duration: 0.9, stagger: 0.08, ease: "power2.inOut" }, 0.2)
      .from(el.querySelectorAll(".glabel"), { opacity: 0, y: 6, duration: 0.5, stagger: 0.06 }, 0.6);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); };
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 460 400" className="w-full max-w-[520px] overflow-visible">
      <defs>
        <radialGradient id="clayL" cx="35%" cy="28%" r="75%"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#ececec" /><stop offset="1" stopColor="#cfcfcf" /></radialGradient>
        <radialGradient id="clayD" cx="35%" cy="28%" r="75%"><stop offset="0" stopColor="#555" /><stop offset=".55" stopColor="#1c1c1c" /><stop offset="1" stopColor="#0a0a0a" /></radialGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="8" stdDeviation="8" floodOpacity=".16" /></filter>
      </defs>
      {paths.map((p) => (
        <path key={p.key} id={`e-${p.key}`} className="edge" d={p.d} pathLength={1} strokeDasharray="1" strokeDashoffset="1" fill="none"
          stroke={MAIN_EDGES.has(p.key) ? "#111" : "#bdbdbd"} strokeWidth={MAIN_EDGES.has(p.key) ? 1.6 : 1.1} />
      ))}
      {drawn && !reduced() && paths.filter((p) => MAIN_EDGES.has(p.key)).map((p, i) => (
        <circle key={p.key} r="4.5" fill="#111">
          <animateMotion dur={`${2.2 + i * 0.4}s`} repeatCount="indefinite" begin={`${i * 0.5}s`}><mpath href={`#e-${p.key}`} /></animateMotion>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.85;1" dur={`${2.2 + i * 0.4}s`} begin={`${i * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {NODES.map((n) => (
        <g key={n.id}>
          <g className="gnode" filter="url(#soft)">
            <circle cx={n.x} cy={n.y} r={n.r} fill={`url(#${n.dark ? "clayD" : "clayL"})`} />
            <circle cx={n.x} cy={n.y} r={n.r - 0.5} fill="none" stroke={n.dark ? "#ffffff22" : "#0000000d"} />
            {n.r > 15 && drawn && !reduced() && <circle cx={n.x} cy={n.y} r={n.r + 8} fill="none" stroke="#111" strokeOpacity=".15"><animate attributeName="r" values={`${n.r + 2};${n.r + 16}`} dur="2.4s" repeatCount="indefinite" /><animate attributeName="stroke-opacity" values=".25;0" dur="2.4s" repeatCount="indefinite" /></circle>}
          </g>
          {n.label && (() => {
            // key: above its node (edges leave it down/right); vault: right; node + receipt: below
            const pos = n.id === "key" ? { x: n.x, y1: n.y - n.r - 26, y2: n.y - n.r - 10, a: "middle" as const }
              : n.id === "vault" ? { x: n.x + n.r + 12, y1: n.y - 2, y2: n.y + 15, a: "start" as const }
              : { x: n.x, y1: n.y + n.r + (n.id === "node" ? 22 : 20), y2: n.y + n.r + (n.id === "node" ? 39 : 36), a: "middle" as const };
            return (
              <g className="glabel">
                <text x={pos.x} y={pos.y1} textAnchor={pos.a} fontSize="14" fontWeight="600" fill="#111">{n.label}</text>
                <text x={pos.x} y={pos.y2} textAnchor={pos.a} fontSize="11.5" fill="#6b6b6b">{n.sub}</text>
              </g>
            );
          })()}
        </g>
      ))}
    </svg>
  );
}
export function Spec() {
  const node = useNode();
  const S = SPEC_FALLBACK;
  const spec: [string, string, string][] = [
    ["Rate", `${S.rate} USDG`, "Per started second of a session."],
    ["Budget", `${S.maxBudget} USDG`, `The most one session can hold (~${S.maxMinutes} min). Unused budget is refunded.`],
    ["Memory", S.memory, "Hard limit. A command that goes over is stopped."],
    ["CPU", S.cpu, `At most ${S.pids} processes and ${S.fileSize} per file.`],
    ["Network", S.network, "No traffic in or out of the sandbox."],
    ["Idle", `${S.idle} s`, "A session with no command running closes itself."],
    ["Cold start", `${SITE.coldStartP50} ms`, "Box ready in this time (p50), from create to first command."],
    ["Chain", String(S.chainId), `Robinhood Chain. Deposits count after ${S.confirmations} confirmations.`],
  ];
  return (
    <section id="spec" className="shell mt-6 scroll-mt-24">
      <div className="panel grid items-center gap-10 px-5 py-14 sm:px-12 sm:py-20 lg:grid-cols-[0.95fr_1.05fr]">
        <Backdrop v={4} quiet />
        <div data-reveal className="tile relative grid place-items-center overflow-hidden p-6 sm:p-10">
          <div className="dots absolute inset-0" />
          <div className="relative w-full"><NodeGraph /></div>
        </div>
        <div>
          <div className="eyebrow">Specification</div>
          <Split lines={["Node", "specification."]} className="h-section mt-4" />
          <div data-stagger className="mt-8 overflow-hidden rounded-[18px] border border-line">
            {spec.map(([k, v, d]) => (
              <div key={k} className="grid grid-cols-[84px_1fr] gap-x-4 gap-y-0.5 border-t border-line px-5 py-3.5 transition-colors first:border-0 hover:bg-soft sm:grid-cols-[96px_130px_1fr]">
                <span className="text-[13px] text-mute">{k}</span>
                <span className="font-mono text-[15px] font-medium">{v}</span>
                <span className="col-span-2 text-[13px] text-mute sm:col-span-1">{d}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-right font-mono text-[11px] text-mute">Published limits of the public node{node ? ` · ${node.node.id.slice(0, 10)}…` : ""}</div>
        </div>
      </div>
    </section>
  );
}

/* ---------- sandbox tunnel transition ---------- */
const SQ = 26;
export function Tunnel() {
  const section = useRef<HTMLElement>(null);
  const sqs = useRef<HTMLDivElement[]>([]);
  const label = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const render = (p: number) => {
    sqs.current.forEach((el, i) => {
      if (!el) return;
      const s = 0.1 * Math.pow(1.36, i - 10 + p * 11);
      el.style.transform = `translate(-50%,-50%) scale(${s}) rotate(${(i % 2 ? 1 : -1) * p * 5}deg)`;
      el.style.opacity = String(Math.max(0, Math.min(1, (6 - s) / 3, s * 6)));
    });
    if (label.current) { label.current.style.transform = `translate(-50%,-50%) scale(${1 + p * 0.5})`; label.current.style.opacity = String(Math.max(0, 1 - Math.max(0, p - 0.55) / 0.3)); }
  };
  useEffect(() => {
    render(0.15);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      setPinned(true);
      const o = { p: 0 };
      const tw = gsap.to(o, { p: 1, ease: "none", onUpdate: () => render(o.p),
        scrollTrigger: { trigger: section.current, start: "top top", end: () => "+=" + window.innerHeight * 1.8, pin: true, scrub: 0.6 } });
      ScrollTrigger.sort(); ScrollTrigger.refresh();
      return () => { tw.scrollTrigger?.kill(); tw.kill(); setPinned(false); render(0.15); };
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={section} aria-label="Entering the sandbox" className={`relative mt-6 overflow-hidden ${pinned ? "h-[100svh]" : "h-[60svh]"}`}>
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_50%,#ffffff_0%,#ededed_75%)]" />
      <svg className="absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
        {[[0, 0], [100, 0], [0, 100], [100, 100], [50, 0], [50, 100], [0, 50], [100, 50]].map(([x, y], i) => <line key={i} x1="50" y1="50" x2={x} y2={y} stroke="#111" strokeOpacity=".07" strokeWidth=".15" vectorEffect="non-scaling-stroke" />)}
      </svg>
      {Array.from({ length: SQ }, (_, i) => (
        <div key={i} ref={(el) => { if (el) sqs.current[i] = el; }} className="absolute top-1/2 left-1/2 size-[56vmin] rounded-[7%] border-[1.5px] border-ink/25 will-change-transform" style={{ boxShadow: "0 0 0 1px rgba(255,255,255,.6) inset" }} />
      ))}
      <div ref={label} className="absolute top-1/2 left-1/2 flex flex-col items-center gap-3 will-change-transform">
        <span className="clay-dark grid size-14 place-items-center rounded-[18px] text-white"><Glyph name="box" className="size-6" /></span>
        <span className="rounded-full border border-line bg-card/90 px-5 py-2 text-[15px] font-medium shadow-lift backdrop-blur">Entering the sandbox</span>
        <span className="font-mono text-[11px] text-mute">no network · read-only · /work only</span>
      </div>
    </section>
  );
}

/* ---------- 06 start a session ---------- */
export function Start() {
  const [where, setWhere] = useState<"cloud" | "local">("cloud");
  const [worker, setWorker] = useState("python");
  const [budget, setBudget] = useState("0.02");
  const [cmd, setCmd] = useState('python3 -c "print(6*7)"');
  const bOk = /^\d+(\.\d{1,6})?$/.test(budget) && Number(budget) > 0 && Number(budget) <= 2;
  const line = useMemo(() => {
    const parts = ["npx tickbox run"];
    if (where === "cloud") parts.push("--cloud");
    parts.push(`--worker ${worker}`, `--budget ${bOk ? budget : "0.02"}`, "--", cmd.trim() || "echo hello");
    return parts.join(" ");
  }, [where, worker, budget, cmd, bOk]);
  const covers = bOk ? Math.floor(Number(budget) / 0.0004) : 0;
  return (
    <section id="start" className="shell mt-6 scroll-mt-24">
      <div className="panel grid gap-10 px-5 py-14 sm:px-12 sm:py-20 lg:grid-cols-[0.85fr_1.15fr]">
        <Backdrop v={5} quiet />
        <div>
          <div className="eyebrow">Start</div>
          <Split lines={["Start."]} className="h-section mt-4" />
          <div data-stagger>
            <p className="mt-5 text-[15.5px] leading-relaxed text-mute">Choose where it runs, pick a worker and type the command. You get the exact line to paste into any terminal with Node 18 or newer.</p>
            <p className="mt-3 text-[15.5px] leading-relaxed text-mute">The first run creates your key in <span className="font-mono text-ink">~/.tickbox</span> and prints your account. New accounts get 0.02 USDG of free cloud time. After that, fund the account with USDG.</p>
            <p className="mt-3 text-[15.5px] leading-relaxed text-mute">On your own machine it&apos;s free, metered the same way and closed with the same signed receipt.</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <a href="/fund/" className="btn-dark h-11 px-6">Fund your account</a>
              <a href="/docs/" className="btn-light h-11 px-6">Read the docs</a>
            </div>
          </div>
        </div>
        <div data-reveal className="tile p-3 sm:p-5">
          <div className="text-[13px] font-medium text-mute">Where it runs</div>
          <div className="relative mt-2 grid grid-cols-2 gap-1 rounded-[16px] bg-line/60 p-1">
            <span className="absolute top-1 bottom-1 left-1 w-[calc(50%-6px)] rounded-[13px] bg-card shadow-soft transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ transform: where === "local" ? "translateX(calc(100% + 4px))" : "none" }} />
            {([["cloud", "Tickbox cloud", "Free trial, then USDG"], ["local", "This machine", "Free, runs locally"]] as const).map(([k, t, d]) => (
              <button key={k} type="button" onClick={() => setWhere(k)} className="relative rounded-[13px] px-3 py-2.5 text-left">
                <div className="text-[14px] font-semibold">{t}</div>
                <div className="text-[12px] text-mute">{d}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <label className="block">
              <span className="text-[13px] font-medium text-mute">Worker</span>
              <select value={worker} onChange={(e) => setWorker(e.target.value)} className="field mt-1.5">
                <option value="python">Python 3.12</option><option value="node">Node 24</option><option value="shell">POSIX shell</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[13px] font-medium text-mute">Budget (USDG)</span>
              <input value={budget} onChange={(e) => setBudget(e.target.value.trim())} inputMode="decimal" className={`field mt-1.5 font-mono ${bOk ? "" : "border-bad"}`} />
              <span className={`mt-1 block text-[12px] ${bOk ? "text-mute" : "text-bad"}`}>{bOk ? `Covers up to ${covers} s at 0.0004 USDG/s` : "Enter an amount above 0 and at most 2"}</span>
            </label>
          </div>
          <label className="mt-3 block">
            <span className="text-[13px] font-medium text-mute">Command</span>
            <textarea value={cmd} onChange={(e) => setCmd(e.target.value)} rows={3} spellCheck={false} className="field mt-1.5 h-auto py-3 font-mono text-[13px]" />
          </label>
          <div className="term mt-4 p-4 shadow-lift">
            <div className="mb-2 flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-white/20" /><span className="size-2.5 rounded-full bg-white/20" /><span className="size-2.5 rounded-full bg-white/20" /><span className="ml-2 text-[11px] text-white/50">Your command</span></div>
            <code className="block min-h-[3em] break-all text-white"><Typewriter text={line} /></code>
          </div>
          <div className="mt-4 flex justify-end"><Copy text={line} label="Copy command" className="btn-dark h-11 px-6" /></div>
        </div>
      </div>
    </section>
  );
}
