import type { Metadata } from "next";
import DocPage from "@/components/DocPage";
import StatusBoard from "./StatusBoard";

export const metadata: Metadata = { title: "Status · Tickbox", description: "Live status of the Tickbox public node, checked from your browser." };

export default function Status() {
  return (
    <DocPage active="status" eyebrow="Status" title="System status" intro="Checked from your browser every 15 seconds against the public node. Nothing here is cached by us.">
      <StatusBoard />
    </DocPage>
  );
}
