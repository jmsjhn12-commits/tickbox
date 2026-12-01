"use client";
// A dotted landscape: rolling hills made of thousands of points, drifting slowly, with a few twinkling stars.
// Plain canvas 2D (no second WebGL context next to the cube), paused off-screen, one still frame for reduced motion.
import { useEffect, useRef } from "react";
import { reduced } from "@/lib/motion";

type Props = { className?: string; color?: string; density?: number; sideFade?: boolean; horizonAt?: number; alpha?: number; flip?: boolean; fps?: number; stars?: number };

export default function ParticleField({ className = "", color = "17,17,17", density = 1, sideFade = true, horizonAt = 0.4, alpha = 1, flip = false, fps = 60, stars: starCount = 70 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    const COLS = Math.round(170 * density), ROWS = Math.round(64 * density);
    // fixed jitter per point so the field reads as scattered grains, not a grid
    const jx = new Float32Array(COLS * ROWS), jz = new Float32Array(COLS * ROWS);
    for (let i = 0; i < jx.length; i++) { jx[i] = Math.random() - 0.5; jz[i] = Math.random() - 0.5; }
    const stars = Array.from({ length: starCount }, () => ({ x: Math.random(), y: Math.random() * 0.45, r: Math.random() * 1.2 + 0.3, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6 }));

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cv.getBoundingClientRect(); w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // height of the terrain at (x, z) and time t: a few slow, crossing waves
    const height = (x: number, z: number, t: number) =>
      Math.sin(x * 0.9 + t * 0.25) * 0.55 + Math.sin(z * 0.7 - t * 0.18 + x * 0.3) * 0.45 + Math.sin((x + z) * 1.7 + t * 0.4) * 0.12;

    const draw = (time: number) => {
      const t = time / 1000;
      ctx.clearRect(0, 0, w, h);
      const horizon = h * horizonAt, f = h * 0.9, camH = 2.2, cx = w * 0.5;
      for (const s of stars) {
        const a = (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * s.s + s.p))) * alpha;
        ctx.fillStyle = `rgba(${color},${a})`;
        ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, 6.283); ctx.fill();
      }
      for (let r = 0; r < ROWS; r++) {
        const zf = r / (ROWS - 1);
        for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c;
          // rows spaced evenly on screen (uniform in 1/z), columns spread across the view frustum of each row
          const z = 1 / (1 / 14 + (1 / 1.3 - 1 / 14) * Math.min(1, Math.max(0, zf + jz[i] / ROWS)));
          const u = (c + 0.5 + jx[i]) / COLS - 0.5;
          const x = u * z * (w / f) * 1.15;
          const y = height(x + t * 0.35, z + t * 0.2, t);
          const px = cx + (x * f) / z, sx = flip ? w - px : px, sy = horizon + ((camH - y * 1.15) * f) / z * 0.5;
          if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
          // nearer = bigger and darker; crests catch more "light"; fade toward the left where the copy sits
          const near = 1 - (z - 1.3) / 12.7, crest = Math.max(0, y) * 0.3;
          const side = sideFade ? Math.min(1, Math.max(0.1, (px / w - 0.15) / 0.45)) : 0.75;
          const a = (0.08 + near * 0.5 + crest) * side * alpha;
          if (a < 0.03) continue;
          const s = 0.7 + near * 1.6;
          ctx.fillStyle = `rgba(${color},${Math.min(0.7, a)})`;
          ctx.fillRect(sx, sy, s, s);
        }
      }
    };

    let lastDraw = -1e9;
    const loop = (time: number) => { if (visible && time - lastDraw >= 1000 / fps - 1) { lastDraw = time; draw(time); } raf = requestAnimationFrame(loop); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(cv);
    if (reduced()) draw(0); else raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [color, density, sideFade, horizonAt, alpha, flip, fps, starCount]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} />;
}
