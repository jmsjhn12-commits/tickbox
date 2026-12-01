import type { Metadata } from "next";
import DocPage from "@/components/DocPage";
import { SITE, SPEC_FALLBACK as S } from "@/lib/site";

export const metadata: Metadata = { title: "Terms · Tickbox", description: "Terms of use for the Tickbox public node and website." };

export default function Terms() {
  return (
    <DocPage eyebrow="Terms" title="Terms of use" intro="This is a placeholder until the full terms are published. The points below already describe how the service works.">
      <p className="note">Draft. The final terms will replace this page.</p>
      <h2>The service</h2>
      <ul>
        <li>Tickbox rents sealed Linux sandboxes by the second. The rate is {S.rate} USDG per started second; a session holds at most {S.maxBudget} USDG and returns whatever it does not use.</li>
        <li>Compute is paid in USDG. Deposits buy compute and are not withdrawable; unused session budget goes back to your balance.</li>
        <li>The public node is provided as is, without an uptime promise. Open sessions are refunded in full if the node restarts.</li>
      </ul>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t try to break out of the sandbox, attack the node or other users, or get around the free-trial and rate limits. Report security issues as described on the <a href="/security/">security page</a>.</li>
        <li>Don&apos;t run anything that is illegal where you or the node are, and don&apos;t put secrets or other people&apos;s personal data in a box.</li>
      </ul>
      <h2>$TICK</h2>
      <p>${SITE.ticker} is a community token, not an investment product, and gives no access, discount or priority on compute. Compute is always paid in USDG.</p>
      <h2>Software</h2>
      <p>The engine, contracts and website are open source under the MIT license on <a href={SITE.github}>GitHub</a>.</p>
    </DocPage>
  );
}
