import { Footer, SubNav } from "@/components/ui";
import PageParticles from "@/components/PageParticles";

/** Shared frame for the plain text pages (security, terms, privacy, changelog, status). */
export default function DocPage({ eyebrow, title, intro, children, active }: { eyebrow: string; title: string; intro?: React.ReactNode; children: React.ReactNode; active?: string }) {
  return (
    <>
      <PageParticles height={460} />
      <SubNav active={active} />
      <main className="shell py-8">
        <div className="mb-6 px-3 sm:px-6">
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="h-section mt-2 max-w-[820px]">{title}</h1>
          {intro && <div className="mt-4 max-w-[640px] text-[15.5px] leading-relaxed text-mute">{intro}</div>}
        </div>
        <article className="panel prose-tb px-5 py-10 sm:px-12 sm:py-14">{children}</article>
      </main>
      <div className="mt-6"><Footer /></div>
    </>
  );
}
