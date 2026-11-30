"use client";
// Site-wide Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger and Lenis share one clock.
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, reduced, scrollToHash, stage } from "@/lib/motion";

export default function SmoothScroll() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // same-page anchors go through Lenis so they glide instead of jumping
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const m = href.match(/^(?:\/)?(#[\w-]+)$/);
      if (m && (href.startsWith("#") || location.pathname === "/") && scrollToHash(m[1])) {
        e.preventDefault();
        history.replaceState(null, "", m[1]);
      }
    };
    document.addEventListener("click", onClick);

    if (reduced()) return () => { window.removeEventListener("pointermove", onMove); document.removeEventListener("click", onClick); };

    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    stage.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add("lenis");
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      stage.lenis = null;
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
