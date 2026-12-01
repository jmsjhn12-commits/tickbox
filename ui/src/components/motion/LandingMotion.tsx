"use client";
// Wires every declarative reveal on the landing page: data-hero-line / data-hero-fade (after the intro),
// data-split headings, .eyebrow labels, data-reveal blocks and data-stagger groups. Reduced motion gets plain fades.
// Every tween is fromTo with explicit end values: a `from` would read its end state from computed style,
// which is wrong while a CSS transition or a reverted context is still settling.
import { useEffect } from "react";
import { gsap, onIntroDone, ScrollTrigger, stage } from "@/lib/motion";

const SHOWN = { opacity: 1, x: 0, y: 0, yPercent: 0, rotate: 0, scale: 1 };

export default function LandingMotion() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    let ro: ResizeObserver | null = null;
    const off = onIntroDone(() => {
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" }, (c) => {
        const full = !!c.conditions?.motion;
        // reveal when 15% of the element is in view; every reveal is at most 300 ms
        const st = (trigger: Element) => ({ trigger, start: "top 85%", once: true });
        const D = 0.3;
        if (!full) {
          // reduced motion: everything simply shown, no tween at all
          gsap.set("[data-hero-line] .sw, [data-hero-fade], [data-hero-cube], main .eyebrow, [data-split] .sw, [data-reveal], [data-stagger] > *", { clearProps: "all", opacity: 1 });
          stage.heroProgress = 0;
          return;
        }
        gsap.timeline({ defaults: { ease: "power2.out", duration: D } })
          .fromTo("[data-hero-line] .sw", { y: 18, opacity: 0 }, { ...SHOWN, stagger: 0.02 })
          .fromTo("[data-hero-fade]", { y: 14, opacity: 0 }, { ...SHOWN, stagger: 0.05 }, 0.12)
          .fromTo("[data-hero-cube]", { scale: 0.94, opacity: 0 }, { ...SHOWN }, 0.05);

        ScrollTrigger.create({ trigger: "#top", start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => { stage.heroProgress = s.progress; } });
        gsap.fromTo("[data-hero-copy]", { y: 0, opacity: 1 }, { y: -60, opacity: 0.35, ease: "none", scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true } });

        gsap.utils.toArray<HTMLElement>("main .eyebrow").forEach((el) => {
          if (el.closest("#top")) return;
          gsap.fromTo(el, { y: 8, opacity: 0 }, { ...SHOWN, duration: D, ease: "power2.out", scrollTrigger: st(el) });
        });
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          const words = el.querySelectorAll(".sw");
          // whole heading done in <= 300 ms: short word fade + a tiny stagger capped by the word count
          const stagger = Math.min(0.02, 0.1 / Math.max(1, words.length));
          gsap.fromTo(words, { y: 12, opacity: 0 }, { ...SHOWN, duration: D - stagger * words.length, stagger, ease: "power2.out", scrollTrigger: st(el) });
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.fromTo(el, { y: 16, opacity: 0 }, { ...SHOWN, duration: D, ease: "power2.out", scrollTrigger: st(el), clearProps: "transform,opacity" });
        });
        gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((el) => {
          const kids = el.children, stagger = Math.min(0.04, 0.12 / Math.max(1, kids.length));
          gsap.fromTo(kids, { y: 14, opacity: 0 }, { ...SHOWN, duration: D - stagger, stagger, ease: "power2.out", scrollTrigger: st(el), clearProps: "transform,opacity" });
        });
      });
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      let t = 0;
      ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 200); });
      ro.observe(document.body);
    });
    return () => { off(); ro?.disconnect(); mm.revert(); };
  }, []);
  return null;
}
