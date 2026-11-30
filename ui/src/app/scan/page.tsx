import type { Metadata } from "next";
import { Footer, SubNav } from "@/components/ui";
import Scan from "./Scan";

export const metadata: Metadata = { title: "Tickbox Scan", description: "Every closed Tickbox session and its signed receipt, verified in your browser." };

export default function ScanPage() {
  return (
    <>
      <SubNav active="scan" />
      <main className="shell py-8"><Scan /></main>
      <Footer />
    </>
  );
}
