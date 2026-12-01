import type { Metadata } from "next";
import DocPage from "@/components/DocPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy · Tickbox", description: "What the Tickbox website and public node keep about you." };

export default function Privacy() {
  return (
    <DocPage eyebrow="Privacy" title="Privacy" intro="This is a placeholder until the full policy is published. It already describes what the site and the public node actually keep.">
      <p className="note">Draft. The final privacy policy will replace this page.</p>
      <h2>No accounts, no tracking</h2>
      <ul>
        <li>There is no sign-up, email or password. Your account is an ed25519 key made on your machine or in your browser.</li>
        <li>The website sets no cookies and loads no analytics or advertising scripts.</li>
        <li>The browser pages keep their key in your browser&apos;s local storage so you can come back to it. Clear the site data to remove it.</li>
      </ul>
      <h2>What the public node keeps</h2>
      <ul>
        <li><strong>Sessions and receipts:</strong> account id (a hash of your public key), worker, seconds, amounts, status and the signed receipt. Receipts are public by design so anyone can check them.</li>
        <li><strong>Free-trial limit:</strong> a hash of the requesting address, so the trial can be given at most twice per address per day.</li>
        <li><strong>Server logs:</strong> standard web server access logs (address, time, path) for operations and abuse prevention.</li>
        <li><strong>Your code and output</strong> pass through the node while a session runs and are deleted with the box when it stops.</li>
      </ul>
      <h2>On chain</h2>
      <p>Deposits to the vault and anchored receipt batches are public on Robinhood Chain and can&apos;t be deleted.</p>
      <h2>Contact</h2>
      <p>Questions: open an issue on <a href={SITE.github}>GitHub</a>.</p>
    </DocPage>
  );
}
