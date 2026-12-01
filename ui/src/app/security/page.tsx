import type { Metadata } from "next";
import DocPage from "@/components/DocPage";
import { SITE, SPEC_FALLBACK as S } from "@/lib/site";

export const metadata: Metadata = { title: "Security model · Tickbox", description: "How a Tickbox sandbox is isolated, what it limits, what it does not guarantee, and how to report a vulnerability." };

export default function Security() {
  return (
    <DocPage active="security" eyebrow="Security" title="Security model"
      intro={<>A Tickbox node runs code from strangers. This page says how each session is fenced in, which limits apply, what we do <strong className="text-ink">not</strong> promise, and how to tell us about a hole.</>}>
      <h2>Isolation layers</h2>
      <p>Every session gets its own fresh box. The public node at tickbox.cloud runs boxes as Docker containers on the <strong>gVisor</strong> runtime (<code>runsc</code>), a user-space kernel that sits between the box and the host kernel. Self-hosted nodes can use the <strong>bubblewrap</strong> runner instead, which adds its own namespaces and a <strong>seccomp</strong> filter.</p>
      <ul>
        <li><strong>One box per session.</strong> Nothing is shared between sessions or accounts.</li>
        <li><strong>No network.</strong> The box has no network interface besides loopback (<code>--network none</code>): nothing goes in or out.</li>
        <li><strong>Read-only system.</strong> The root filesystem is mounted read-only. Only <code>/work</code> and <code>/tmp</code> are writable, and both live in memory.</li>
        <li><strong>No root.</strong> Code runs as an unprivileged user (uid 1000), every Linux capability is dropped, and <code>no-new-privileges</code> blocks setuid escalation.</li>
        <li><strong>Syscall filtering.</strong> gVisor serves system calls itself rather than passing them to the host kernel. The bubblewrap runner uses a seccomp filter.</li>
        <li><strong>Wiped on stop.</strong> When the session stops, idles out or runs out of budget, the box and its <code>/work</code> are deleted. Nothing carries over to the next session.</li>
      </ul>

      <h2>Resource limits</h2>
      <table>
        <tbody>
          <tr><th>Memory</th><td>{S.memory}, no swap. A command that goes over is stopped.</td></tr>
          <tr><th>CPU</th><td>{S.cpu}</td></tr>
          <tr><th>Processes</th><td>at most {S.pids}</td></tr>
          <tr><th>Disk</th><td><code>/work</code> 512 MB and <code>/tmp</code> 256 MB, both in memory</td></tr>
          <tr><th>Budget</th><td>at most {S.maxBudget} USDG per session (~{S.maxMinutes} min at {S.rate} USDG/s)</td></tr>
          <tr><th>Idle</th><td>a session with no command running closes after {S.idle} s</td></tr>
          <tr><th>Sessions</th><td>one open session per account and per agent key</td></tr>
        </tbody>
      </table>

      <h2>Requests and receipts</h2>
      <ul>
        <li>Every API call is signed with the caller&apos;s ed25519 key over method, path, timestamp, nonce and body hash. Requests older than 60 s or with a reused nonce are refused.</li>
        <li>Every closed session ends in a receipt signed by the node&apos;s own ed25519 key. Anyone can check it with <code>npx tickbox verify</code> or on <a href="/scan/">Scan</a>.</li>
        <li>Agent keys carry their own spend limit, expiry and allowed workers, and can be revoked at any time; revoking one stops its open sessions.</li>
      </ul>

      <h2>What is not guaranteed</h2>
      <ul>
        <li><strong>No secrecy from the node operator.</strong> The operator of a node can see the code you send and what it prints. Don&apos;t put secrets, keys or personal data in a box.</li>
        <li><strong>No escape-proof promise.</strong> gVisor and the other layers make escaping hard, not impossible. A new kernel or runtime bug could break isolation.</li>
        <li><strong>No side-channel protection</strong> beyond what gVisor and the host give, for example against timing attacks between boxes on the same machine.</li>
        <li><strong>No correctness proof.</strong> A receipt proves that the node signed those seconds and amounts, not that your program produced the right answer.</li>
        <li><strong>No persistence and no uptime promise.</strong> Boxes are wiped on stop, and the public node can restart; open sessions are refunded in full when it does.</li>
        <li><strong>No anchoring yet.</strong> Receipts are batched for Robinhood Chain, but they are only written on chain once the anchor contract is deployed.</li>
      </ul>

      <h2>Reporting a vulnerability</h2>
      <p>Please report security issues privately, not in a public issue.</p>
      <ul>
        <li>Use <a href={SITE.securityReport}>Report a vulnerability</a> in the Security tab of the <a href={SITE.github}>GitHub repository</a>. The report stays private between you and the maintainers.</li>
        <li>Include what you found, the steps or a minimal proof of concept, and the impact you expect. Test only against your own sessions and accounts.</li>
        <li>Please give us a reasonable time to fix it before you publish. We&apos;ll credit you if you want to be named.</li>
      </ul>
    </DocPage>
  );
}
