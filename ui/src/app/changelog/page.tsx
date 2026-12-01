import type { Metadata } from "next";
import DocPage from "@/components/DocPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Changelog · Tickbox", description: "What changed in the Tickbox CLI, SDK, MCP server, node and website." };

const LOG: { v: string; date: string; items: string[] }[] = [
  { v: "Website", date: "2026-12-01", items: [
    "Public node live at tickbox.cloud and api.tickbox.cloud.",
    "New pages: Security model, Status, Terms, Privacy and this changelog.",
    "Specification and pricing are now plain server-rendered text; cold start (p50) published.",
    "Download a sample receipt straight from the node.",
  ] },
  { v: "0.3.0", date: "2026-11-30", items: [
    "First npm release of the tickbox CLI, SDK and MCP server (no dependencies).",
    "Agent keys: per-agent spend limit, expiry, allowed workers, instant revoke.",
    "Receipts batched into Merkle roots for anchoring on Robinhood Chain; tickbox verify checks the anchor.",
    "MCP server with eight tools, files in and out of /work, and a spend cap per run.",
  ] },
];

export default function Changelog() {
  return (
    <DocPage eyebrow="Changelog" title="Changelog" intro={<>Releases of the <a className="underline underline-offset-4" href={SITE.npm}>tickbox package</a>, the node and this website.</>}>
      <ol className="log">
        {LOG.map((r) => (
          <li key={r.v + r.date}>
            <div className="flex flex-wrap items-baseline gap-x-3"><h2 className="!mt-0">{r.v}</h2><time className="font-mono text-[12px] text-mute">{r.date}</time></div>
            <ul>{r.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </li>
        ))}
      </ol>
    </DocPage>
  );
}
