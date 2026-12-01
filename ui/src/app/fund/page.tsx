import type { Metadata } from "next";
import PageParticles from "@/components/PageParticles";
import { Footer, SubNav } from "@/components/ui";
import Fund from "./Fund";

export const metadata: Metadata = { title: "Tickbox · Fund your account", description: "Deposit USDG on Robinhood Chain into your Tickbox account." };

export default function FundPage() {
  return (
    <>
      <PageParticles height={620} horizonAt={0.38} sideFade={false} />
      <SubNav active="fund" />
      <main className="shell py-8"><Fund /></main>
      <Footer />
    </>
  );
}
