import type { Metadata } from "next";
import PageParticles from "@/components/PageParticles";
import { Footer, SubNav } from "@/components/ui";
import Playground from "./Playground";

export const metadata: Metadata = { title: "Start · Tickbox", description: "Run code in a real Tickbox sandbox from your browser, metered by the second." };

export default function PlayPage() {
  return (
    <>
      <PageParticles />
      <SubNav active="play" />
      <main className="shell py-8">
        <div className="mb-6 px-3 sm:px-6">
          <div className="eyebrow">Start · in your browser</div>
          <h1 className="h-section mt-2">Run code in the sandbox.</h1>
          <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed text-mute">This page makes an account key in your browser, signs every request, pays by the second and checks the receipt the node signs. Nothing to install.</p>
        </div>
        <Playground />
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[["Your key, your account", "An ed25519 key is made in this browser and kept here. It signs every request. New keys get a small free trial."],
            ["Sealed and metered", "Your code runs in a fresh sandbox with no network, billed per started second at 0.0004 USDG."],
            ["Proof at the end", "The node signs a receipt. This page checks the signature, the key and the arithmetic itself."]].map(([h, p]) => (
            <div key={h} className="card p-5"><h3 className="text-[15px] font-semibold">{h}</h3><p className="mt-1.5 text-[13px] leading-relaxed text-mute">{p}</p></div>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
