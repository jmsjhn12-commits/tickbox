"use client";
// The dotted landscape as a quiet backdrop for a panel. Variants alternate the horizon and which side is dense,
// so consecutive sections don't look stamped. Sits under the panel's content (the panel is an isolated stack).
import ParticleField from "@/components/ParticleField";

const VARIANTS = [
  { horizonAt: 0.52, flip: false }, { horizonAt: 0.58, flip: true }, { horizonAt: 0.46, flip: false },
  { horizonAt: 0.62, flip: true }, { horizonAt: 0.5, flip: true }, { horizonAt: 0.56, flip: false },
];

// quiet: for sections full of text or tables. About 70% fewer particles, fainter, and a solid veil behind the content.
export default function Backdrop({ v = 0, dark = false, alpha = 0.72, quiet = false }: { v?: number; dark?: boolean; alpha?: number; quiet?: boolean }) {
  const p = VARIANTS[v % VARIANTS.length];
  if (quiet) alpha = 0.28;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
      <ParticleField className="absolute inset-0 size-full" density={quiet ? 0.32 : 0.6} stars={quiet ? 12 : 48} fps={30} alpha={dark ? alpha * 0.8 : alpha}
        color={dark ? "255,255,255" : "17,17,17"} horizonAt={p.horizonAt} flip={p.flip} />
    </div>
  );
}
