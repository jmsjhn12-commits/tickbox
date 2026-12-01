"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { gsap, reduced } from "@/lib/motion";

/** Heading split into words (no clipping mask, so a word is never shown cut in half); LandingMotion fades them in. */
export function Split({ lines, as: Tag = "h2", className = "", hero = false }: { lines: string[]; as?: "h1" | "h2" | "h3"; className?: string; hero?: boolean }) {
  return (
    <Tag className={className} {...(hero ? { "data-hero-line": "" } : { "data-split": "" })}>
      {lines.map((line, li) => (
        <Fragment key={li}>
          {li > 0 && <br />}
          {line.split(" ").map((w, wi) => (
            <Fragment key={wi}>
              {wi > 0 && " "}
              <span className="inline-block"><span className={`sw inline-block will-change-transform${w.startsWith("~") ? " text-fade" : ""}`}>{w.replace(/^~/, "")}</span></span>
            </Fragment>
          ))}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Counts up to `value` the first time it is seen, then tweens to each new value. Keeps the value's decimals. */
export function CountUp({ value, className = "", format }: { value: string | number; className?: string; format?: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const seen = useRef(false);
  const target = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  const dec = (String(value).split(".")[1] ?? "").replace(/\D.*$/, "").length;
  const fmt = format ?? ((n: number) => n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }));

  useEffect(() => {
    const node = el.current; if (!node) return;
    if (!Number.isFinite(target)) { node.textContent = String(value); return; }
    const run = () => {
      if (reduced()) { shown.current = target; node.textContent = fmt(target); return; }
      const o = { v: shown.current };
      gsap.to(o, { v: target, duration: seen.current ? 0.8 : 1.6, ease: "power3.out", onUpdate: () => { shown.current = o.v; node.textContent = fmt(o.v); } });
      seen.current = true;
    };
    if (seen.current) { run(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.4 });
    io.observe(node);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return <span ref={el} className={`tabular-nums ${className}`}>{Number.isFinite(target) ? fmt(0) : String(value)}</span>;
}

/** Types `text`, keeping whatever prefix it shares with the previous text. */
export function Typewriter({ text, className = "", cps = 140 }: { text: string; className?: string; cps?: number }) {
  const [n, setN] = useState(text.length);
  const prev = useRef(text);
  useEffect(() => {
    if (reduced()) { setN(text.length); prev.current = text; return; }
    let i = 0; const p = prev.current;
    while (i < p.length && i < text.length && p[i] === text[i]) i++;
    prev.current = text;
    let cur = i, raf = 0, last = performance.now();
    setN(cur);
    const step = (now: number) => {
      cur = Math.min(text.length, cur + Math.max(1, Math.round(((now - last) / 1000) * cps)));
      last = now; setN(cur);
      if (cur < text.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text, cps]);
  return <span className={className}>{text.slice(0, n)}<span className="caret" aria-hidden /></span>;
}
