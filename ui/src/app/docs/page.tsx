import type { Metadata } from "next";
import PageParticles from "@/components/PageParticles";
import { Footer, SubNav } from "@/components/ui";

export const metadata: Metadata = { title: "Tickbox Docs", description: "CLI, SDK, HTTP API, receipts, funding and the MCP server for Tickbox per-second compute." };

const TOC = [["quickstart", "Quickstart"], ["local", "Local vs cloud"], ["cli", "CLI"], ["sdk", "SDK"], ["sandbox", "Sandbox & limits"], ["pricing", "Pricing"],
  ["funding", "Funding"], ["receipts", "Receipts"], ["subkeys", "Agent keys"], ["anchoring", "Anchoring"], ["api", "HTTP API"], ["mcp", "MCP server"]] as const;

const Code = ({ children }: { children: string }) => <pre className="term mt-3 overflow-x-auto p-4 text-[12.5px]"><code>{children}</code></pre>;
const C = ({ children }: { children: React.ReactNode }) => <code className="rounded-[6px] bg-soft px-1.5 py-0.5 font-mono text-[0.88em] text-ink">{children}</code>;
function Sec({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-10 pb-2 first:border-0 first:pt-0">
      <h2 className="text-[24px] font-semibold tracking-[-0.02em]">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-mute [&_strong]:text-ink">{children}</div>
    </section>
  );
}
function Table({ head, rows }: { head: string[]; rows: (string | React.ReactNode)[][] }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-[14px] border border-line">
      <table className="w-full min-w-[520px] text-left text-[13px]">
        <thead className="bg-soft text-mute"><tr>{head.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line text-ink">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={`px-4 py-2.5 align-top ${j === 0 ? "font-mono whitespace-nowrap" : ""}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Docs() {
  return (
    <>
      <PageParticles />
      <SubNav active="docs" />
      <main className="shell py-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <nav className="panel flex gap-1 overflow-x-auto p-2 lg:flex-col">
              {TOC.map(([id, l]) => <a key={id} href={`#${id}`} className="rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap text-mute hover:bg-soft hover:text-ink">{l}</a>)}
            </nav>
          </aside>
          <article className="panel isolate min-w-0 px-5 py-10 sm:px-10">
            <PageParticles height={210} horizonAt={0.12} />
            <div className="eyebrow">Docs</div>
            <h1 className="h-section mt-2 mb-10">Tickbox documentation</h1>

            <Sec id="quickstart" title="Quickstart">
              <p>Needs Node 18.17 or newer. The package has no dependencies. Run it without installing:</p>
              <Code>{`npx tickbox run -- echo hello                 # local: metered + signed, free
npx tickbox run --cloud -- echo hello         # cloud sandbox, uses the free trial
npm install -g tickbox                        # or install it`}</Code>
              <p>Your account is the ed25519 key the CLI creates at <C>~/.tickbox/node.key</C> (mode 0600). No sign-up, no API key. A new account gets <strong>0.02 USDG</strong> of free cloud time on its first request to the node, once (about 50 seconds).</p>
            </Sec>

            <Sec id="local" title="Local vs cloud">
              <p><strong>Local</strong> (default, no <C>--cloud</C>): the command runs on your machine, seconds are metered and the receipt is signed by your local key with <C>settlement: &quot;local&quot;</C>. No money moves.</p>
              <p><strong>Cloud</strong> (<C>--cloud</C>, <C>--cloud &lt;url&gt;</C> or <C>TICKBOX_CLOUD</C>): the command runs in a sealed sandbox on a Tickbox node. The budget is held from your balance, the seconds are paid, the rest is refunded, and the node signs the receipt with <C>settlement: &quot;ledger&quot;</C>.</p>
              <Code>{`export TICKBOX_CLOUD=https://api.tickbox.cloud   # make cloud the default`}</Code>
            </Sec>

            <Sec id="cli" title="CLI">
              <Table head={["Command", "What it does"]} rows={[
                ["tickbox run [--budget 2.00] [--worker name] [--cloud [url]] -- <cmd>", "Runs the command, meters it per second, stops it when the budget runs out, signs a receipt. Exit code is the command's own, or 124 when the budget ran out."],
                ["tickbox quote <seconds> [--rate]", "Cost of that many seconds."],
                ["tickbox receipts [--json]", "All receipts on this machine, newest first."],
                ["tickbox verify <file | session id | URL> [--offline]", "Checks a receipt's signature and node key, then its anchor on chain (--offline skips the anchor)."],
                ["tickbox keys create --budget 1.00 [--expires 24h] [--workers python,shell] [--label name]", "Makes an agent key paid by this account; saves it to ~/.tickbox/keys/<id>.key."],
                ["tickbox keys list", "Your agent keys with spend, limit, expiry and status."],
                ["tickbox keys revoke <id>", "Revokes a key at once and closes its open sessions."],
                ["tickbox account [--cloud [url]]", "Prints your account id; with a node also balance, deposits, recent sessions and a funding link."],
                ["tickbox whoami", "Key id and public key."],
                ["tickbox mcp [--max-budget 0.10]", "Starts the MCP server on stdio."],
                ["tickbox mcp setup", "Prints the JSON config block for Claude Desktop, Cursor and other clients."],
              ]} />
              <Code>{`tickbox run --budget 2.00 -- python scraper.py
tickbox run --cloud --worker python --budget 0.05 -- python3 -c "print(6*7)"
tickbox run --cloud --worker shell -- sh -c 'cmd1; cmd2'`}</Code>
            </Sec>

            <Sec id="sdk" title="SDK">
              <Code>{`import tickbox from "tickbox";

const s = await tickbox.open({ worker: "python", budget: "0.05", cloud: true });
const r = await s.exec('python3 -c "print(6*7)"');   // { code, stdout, stderr }
const receipt = await s.stop();                       // signed receipt
tickbox.verifyReceipt(receipt);                       // { ok: true }`}</Code>
              <p><C>open</C> takes <C>budget</C> or <C>seconds</C>, plus an <C>onTick</C> callback. Leave out <C>cloud</C> to run locally.</p>
            </Sec>

            <Sec id="sandbox" title="Sandbox & limits">
              <Table head={["Limit", "Value"]} rows={[
                ["Workers", "shell (POSIX sh), python (3.12), node (24)"], ["Memory", "150 MB hard limit"], ["CPU", "0.5 core"],
                ["Processes", "64 max"], ["File size", "64 MB per file"], ["Network", "none — no traffic in or out"],
                ["Filesystem", "read-only system; /work is writable and wiped when the session stops"], ["Idle", "closed after 120 s with no command running"],
                ["Sessions", "1 open session per account"], ["Isolation", "own namespaces (bubblewrap or a locked-down container), seccomp syscall filter, no root"],
              ]} />
            </Sec>

            <Sec id="pricing" title="Pricing">
              <p><strong>0.0004 USDG per started second.</strong> 1.2 s of wall clock bills as 2 seconds. A session holds at most <strong>2 USDG</strong>; whatever is not used is refunded the moment it stops. Money is integer maths in 6-decimal units.</p>
              <Code>{`412 s at 0.0004 = 0.164800 USDG paid · 1.835200 refunded from a 2.00 budget
0.02 trial      = 50 s
0.10 MCP cap    = 250 s`}</Code>
            </Sec>

            <Sec id="funding" title="Funding">
              <p>Deposit USDG to the Tickbox vault on <strong>Robinhood Chain (chain 4663)</strong>. The node credits your account after <strong>3 confirmations</strong>, once per (transaction, log index). Use the <a className="underline" href="/fund/">fund page</a>, or script it:</p>
              <Code>{`1. USDG.approve(vault, amount)                 // USDG has 6 decimals
2. vault.deposit(bytes20 account, uint256 amount)
   event Deposit(bytes20 indexed account, address indexed from, uint256 amount)`}</Code>
              <p>Deposits pay for compute on that node and cannot be withdrawn back to the depositor. Unused session budget always returns to your balance.</p>
            </Sec>

            <Sec id="receipts" title="Receipts">
              <p>Saved as JSON in <C>~/.tickbox/receipts/</C> and served publicly at <C>/v1/receipts/:id</C>.</p>
              <Table head={["Field", "Meaning"]} rows={[
                ["v, mode", "format version; local or cloud"], ["session, account, worker, image", "who ran what, where"], ["opened, closed, seconds", "wall-clock window and billed seconds"],
                ["rate, budget, paid, refund", "6-decimal amounts with currency"], ["status", "completed, budget_exhausted, idle_timeout, interrupted, node_shutdown, failed"],
                ["settlement", "ledger (cloud) or local"], ["key", "the agent key that opened the session, when it was not the account key"], ["execs", "each command with its exit code and signal"], ["output", "sha256 of everything printed to stdout and stderr, in order"],
                ["node", "{ id, pub } — id is the first 20 bytes of sha256(pub)"], ["sig", "ed25519 over the canonical JSON (sorted keys, no whitespace) of every other field"],
              ]} />
              <Code>{`npx tickbox verify ~/.tickbox/receipts/0x….json
npx tickbox verify https://api.tickbox.cloud/v1/receipts/0x…`}</Code>
            </Sec>

            <Sec id="subkeys" title="Agent keys">
              <p>Give every agent its own key: <strong>a spend limit, an expiry, the workers it may use, revoke anytime</strong>. Sessions it opens are paid by your account, and its receipts carry a <C>key</C> field. An agent key cannot make or list other keys. You can also create them on the <a className="underline" href="/play/">Start in your browser</a>.</p>
              <Code>{`tickbox keys create --budget 1.00 --expires 24h --workers python,shell --label my-agent
tickbox keys list
tickbox keys revoke 0x…

TICKBOX_KEY=~/.tickbox/keys/0x….key npx tickbox run --cloud -- echo hello
claude mcp add tickbox -e TICKBOX_KEY=/path/0x….key -- npx -y tickbox mcp`}</Code>
              <p>Registering a key takes two signatures: your account key signs the request, and the new key signs its own grant, so nobody can bind someone else&apos;s key to their account:</p>
              <Code>{`grant = { v: 1, type: "tickbox-subkey", parent: <account id>, key: <new key id>,
          budget: "1.000000", expires: <ISO or null>, workers: [..] | null, label: <string | null> }
sig   = ed25519(new key, canonical(grant))`}</Code>
            </Sec>

            <Sec id="anchoring" title="Anchoring">
              <p>Every minute the node seals the receipts closed since the last batch into one <strong>sha256 Merkle root</strong> and publishes it on Robinhood Chain. A receipt then proves it existed in that batch, and nobody can rewrite it later — not even the node.</p>
              <Code>{`leaf = sha256(0x00 || canonical(receipt))          // whole signed receipt, sig included
node = sha256(0x01 || left || right)               // an odd node moves up as is
root = "0x" + hex

GET /v1/receipts/:id/proof → { index, proof: [{ side: "L"|"R", hash }], anchor: { n, root, status, tx } }
check: recompute the root, then eth_call roots(n) on the contract → must equal root`}</Code>
              <Table head={["TickboxAnchor", "Does"]} rows={[
                ["anchor(uint256 n, bytes32 root, uint256 receipts)", "Node publishes batch n (owner only)."],
                ["roots(uint256 n) → bytes32", "The root published for batch n (selector 0xc2b40ae4)."],
                ["count() → uint256", "Number of batches published."],
                ["event Anchored(uint256 indexed n, bytes32 root, uint256 receipts)", "Emitted for every batch."],
              ]} />
              <p><C>tickbox verify</C> prints the anchor status after the signature check; <C>--offline</C> skips it. <a className="underline" href="/scan/#anchors">Tickbox Scan</a> runs the same check in your browser.</p>
            </Sec>

            <Sec id="api" title="HTTP API">
              <p>Base URL <C>https://api.tickbox.cloud</C>. Public routes need nothing; signed routes carry four headers.</p>
              <Table head={["Route", "Auth", "Does"]} rows={[
                ["GET /v1/node", "public", "node id, rate, workers, limits, deposit details"], ["GET /v1/stats", "public", "sessions, seconds, paid, accounts, recent receipts"],
                ["GET /v1/receipts/:id", "public", "a closed session's receipt"], ["GET /v1/account", "signed", "balance, held funds, deposits, recent sessions"],
                ["POST /v1/sessions", "signed", "{worker, budget} — open a sandbox, hold the budget"], ["POST /v1/sessions/:id/exec", "signed", "{cmd} — output streamed as NDJSON"],
                ["POST /v1/sessions/:id/stop", "signed", "close, settle, return the signed receipt"], ["GET /v1/sessions/:id", "signed", "status, and the receipt once closed"],
                ["GET /v1/receipts/:id/proof", "public", "Merkle proof and batch (or status: unanchored)"], ["GET /v1/anchors", "public", "latest batches: n, root, receipts, status, tx"],
                ["POST /v1/keys", "account", "{pub, budget, expires, workers, label, sig} — register an agent key"], ["GET /v1/keys", "account", "your agent keys"],
                ["POST /v1/keys/:id/revoke", "account", "revoke a key, close its sessions"],
              ]} />
              <Code>{`x-tickbox-key    SPKI public key, base64
x-tickbox-ts     unix time in ms
x-tickbox-nonce  random hex, never reused
x-tickbox-sig    ed25519 over METHOD\\nPATH\\nTS\\nNONCE\\nsha256(body), base64
# requests older than 60 s or with a reused nonce are refused`}</Code>
            </Sec>

            <Sec id="mcp" title="MCP server">
              <p>Give Claude, Cursor or any MCP client its own sandbox. Every run has a spend cap (default <strong>0.10 USDG</strong>, set with <C>--max-budget</C> or <C>TICKBOX_MAX_BUDGET</C>).</p>
              <Code>{`claude mcp add tickbox -- npx -y tickbox mcp
npx tickbox mcp setup        # JSON block for other clients`}</Code>
              <Table head={["Tool", "Does"]} rows={[
                ["tickbox_run", "One shot: code (python, node or sh) or a command, optional files and outputs. Returns stdout, stderr, exit code, seconds, paid, refund and the verified receipt."],
                ["tickbox_session_open", "Opens a persistent sandbox, billed per second, closed after 2 idle minutes."],
                ["tickbox_exec", "Runs code or a command in an open session; /work persists between calls."],
                ["tickbox_session_close", "Closes, settles, refunds and returns the verified receipt."],
                ["tickbox_account", "Account id, balance, free trial, rate, workers and funding instructions."],
                ["tickbox_quote", "Price of a number of seconds."],
                ["tickbox_verify", "Verifies a receipt from a session id, URL or JSON."],
                ["tickbox_receipts", "Latest receipts on this machine."],
              ]} />
              <p><strong>Files</strong> are text <C>content</C> or a <C>local_path</C>, up to 512 KB per call, written into <C>/work</C>. <strong>Outputs</strong> are paths inside <C>/work</C>, saved to <C>~/.tickbox/files/&lt;session&gt;/</C>; text files up to 64 KB also come back inline.</p>
            </Sec>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
