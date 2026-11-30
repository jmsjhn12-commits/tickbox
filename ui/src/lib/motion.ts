"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

/** Shared, mutable motion state read inside animation loops (no React re-renders). */
export const stage = {
  lenis: null as Lenis | null,
  introDone: false,
  heroProgress: 0,
  pointer: { x: 0, y: 0 },
};

export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function finishIntro() {
  if (stage.introDone) return;
  stage.introDone = true;
  window.dispatchEvent(new Event("tickbox:intro"));
}
export function onIntroDone(cb: () => void) {
  if (stage.introDone) { cb(); return () => {}; }
  window.addEventListener("tickbox:intro", cb, { once: true });
  return () => window.removeEventListener("tickbox:intro", cb);
}

export function scrollToHash(hash: string) {
  const el = hash === "#top" ? document.body : document.querySelector(hash);
  if (!el) return false;
  if (stage.lenis) stage.lenis.scrollTo(el as HTMLElement, { offset: hash === "#top" ? 0 : -84, duration: 1.4 });
  else (el as HTMLElement).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
  return true;
}
