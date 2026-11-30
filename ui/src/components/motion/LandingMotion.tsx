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
        const st = (trigger: Element, start = "top 86%") => ({ trigger, start, once: true });
        const fade = { opacity: 0 };

        const hero = gsap.timeline({ defaults: { ease: "power4.out" } });
        if (full) {
          hero.fromTo("[data-hero-line] .sw", { yPercent: 115, rotate: 4 }, { ...SHOWN, duration: 1.1, stagger: 0.07 })
            .fromTo("[data-hero-fade]", { y: 26, opacity: 0 }, { ...SHOWN, duration: 0.9, stagger: 0.08 }, 0.25)
            .fromTo("[data-hero-cube]", { scale: 0.82, opacity: 0, y: 40 }, { ...SHOWN, duration: 1.4, ease: "expo.out" }, 0.1);
        } else hero.fromTo("[data-hero-line], [data-hero-fade], [data-hero-cube]", fade, { opacity: 1, duration: 0.6 });

        ScrollTrigger.create({ trigger: "#top", start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => { stage.heroProgress = full ? s.progress : 0; } });
        if (full) gsap.fromTo("[data-hero-copy]", { y: 0, opacity: 1 }, { y: -90, opacity: 0.15, ease: "none", scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true } });

        gsap.utils.toArray<HTMLElement>("main .eyebrow").forEach((el) => {
          if (el.closest("#top")) return;
          gsap.fromTo(el, { x: full ? -28 : 0, opacity: 0 }, { ...SHOWN, duration: 0.8, ease: "power3.out", scrollTrigger: st(el) });
        });
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          const words = el.querySelectorAll(".sw");
          if (full) gsap.fromTo(words, { yPercent: 110 }, { ...SHOWN, duration: 1, stagger: 0.035, ease: "power4.out", scrollTrigger: st(el) });
          else gsap.fromTo(words, fade, { opacity: 1, duration: 0.6, scrollTrigger: st(el) });
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.fromTo(el, { y: full ? 48 : 0, opacity: 0 }, { ...SHOWN, duration: 1, ease: "power3.out", scrollTrigger: st(el, "top 90%"), clearProps: "transform,opacity" });
        });
        gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((el) => {
          gsap.fromTo(el.children, { y: full ? 40 : 0, opacity: 0, scale: full ? 0.97 : 1 },
            { ...SHOWN, duration: 0.9, stagger: 0.09, ease: "power3.out", scrollTrigger: st(el, "top 88%"), clearProps: "transform,opacity" });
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
