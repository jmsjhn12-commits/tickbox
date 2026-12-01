"use client";
// The hero's dotted landscape, as a band behind the top of every other page (fades out downward).
import ParticleField from "@/components/ParticleField";

export default function PageParticles({ height = 520, horizonAt = 0.2, sideFade = true }: { height?: number; horizonAt?: number; sideFade?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden [mask-image:linear-gradient(180deg,#000_55%,transparent)]" style={{ height }}>
      <ParticleField className="absolute inset-0 size-full" density={0.8} horizonAt={horizonAt} sideFade={sideFade} />
    </div>
  );
}
