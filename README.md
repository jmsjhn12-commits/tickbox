<p align="center">
  <img src="brand/png/github-social-1280x640.png" alt="Tickbox — compute that ticks by the second" width="100%">
</p>

<p align="center">
  <b>Rent a sealed Linux box for your AI agent, one second at a time.</b><br>
  Pay in USDG on Robinhood Chain · give every agent its own capped key · keep a receipt anchored on chain.
</p>

<p align="center">
  <a href="https://tickbox.cloud">Website</a> ·
  <a href="https://tickbox.cloud/play">Playground</a> ·
  <a href="https://tickbox.cloud/scan">Scan</a> ·
  <a href="https://tickbox.cloud/docs">Docs</a> ·
  <a href="https://x.com/tickboxcloud">X</a> ·
  <a href="https://ponsfamily.com/launchpad/0xDe2Ec8783E7bCfb92960e9198975dB8674185Ac4"><b>$TICK</b></a>
</p>

<p align="center">
  <b>$TICK CA</b> (Robinhood Chain, Pons): <code>0xDe2Ec8783E7bCfb92960e9198975dB8674185Ac4</code>
</p>

---

## What you get

| | |
| --- | --- |
| **Sealed box** | Python 3.12, Node 24 or POSIX sh. No network, read-only system, 150 MB, half a core, a private `/work` that is wiped when the session ends. |
| **Per-second price** | 0.0004 USDG for every started second. Your budget is held up front and whatever you don't use comes straight back. |
| **Agent keys** | Hand each agent its own key with a spend limit, an expiry and the workers it may use. Revoke it and its sessions stop on the spot. |
| **Receipts you can prove** | Every session closes with an ed25519 receipt. Each hour the receipts are hashed into a Merkle root and written to Robinhood Chain, so they can't be quietly edited later. |
| **Built for agents** | An MCP server with eight tools, files in and out of the box, and a spend cap per run. |
| **No sign-up** | Your key is your account. New accounts get 50 seconds free. |

## Try it in 30 seconds

```sh
npx tickbox run --cloud -- python3 -c "print('hello from the box')"
```

```
✓ session opened   0x7f3a…c21e
hello from the box
⧗ metered     1s  ░░░░░░░░░░░░  0.0004 USDG
✓ receipt signed   ~/.tickbox/receipts/0x7f3a….json
✓ settled 0.0004 USDG · refund 0.2396 USDG (ledger)
```

No terminal? Run code from the browser at **[tickbox.cloud/play](https://tickbox.cloud/play)**.

Plug it into your agent:

```sh
claude mcp add tickbox -- npx -y tickbox mcp
npx tickbox mcp setup        # config for Claude Desktop, Cursor and other MCP clients
```

## How a session flows

```mermaid
sequenceDiagram
  participant A as Agent (key)
  participant N as Tickbox node
  participant B as Sealed box
  participant C as Robinhood Chain
  A->>N: open {worker, budget}  (signed request)
  N->>N: hold budget from balance
  N->>B: create box
  A->>N: exec {cmd, files, outputs}
  N->>B: run, stream output back
  A->>N: stop
  N->>N: charge seconds used, refund the rest
  N-->>A: receipt signed by the node
  N->>C: hourly: Merkle root of new receipts
```

## Agent keys

```sh
tickbox keys create --budget 1.00 --expires 24h --workers python,shell --label research-agent
claude mcp add tickbox -e TICKBOX_KEY=~/.tickbox/keys/0x….key -- npx -y tickbox mcp
tickbox keys list
tickbox keys revoke 0x…
```

The agent spends from your balance but never past its own limit, can't see your account and can't mint keys. The key holder co-signs the grant, so no one can bind a stranger's key to their account. Every receipt names both the paying `account` and the agent `key`.

## Proof that holds up

```sh
tickbox verify ~/.tickbox/receipts/0x….json
✓ valid · session 0x7f3a…c21e · 1s · paid 0.000400 USDG · signed by node 0x4b0f…5784
✓ anchored · batch 12 · root on chain matches
```

Three checks run locally: the node's ed25519 signature, the node id against its key, and the arithmetic (`paid + refund = budget`). The fourth fetches the receipt's Merkle path from `/v1/receipts/:id/proof` and compares the rebuilt root with `roots(n)` on the `TickboxAnchor` contract. [tickbox.cloud/scan](https://tickbox.cloud/scan) runs all four in your browser.

Hashing rules: `leaf = sha256(0x00 ‖ canonical(receipt))`, `node = sha256(0x01 ‖ left ‖ right)`, an odd node moves up unchanged.

## Pricing

| | Local | Cloud | Agents (MCP) |
| --- | --- | --- | --- |
| Runs on | your machine | a Tickbox node | a Tickbox node |
| Price | free | 0.0004 USDG / s | 0.0004 USDG / s |
| Cap | — | 2 USDG per session | 0.10 USDG per run (configurable) |
| Receipt | signed locally | signed by the node, anchored on chain | same |

Fund an account at [tickbox.cloud/fund](https://tickbox.cloud/fund): approve USDG, then `deposit(bytes20 account, uint256 amount)` on `TickboxVault`. The node credits it after 3 confirmations. Deposits buy compute and aren't withdrawable; unused session budget always returns to your balance.

## CLI

| command | |
| --- | --- |
| `tickbox run [--cloud] [--worker python\|node\|shell] [--budget 0.05] -- <cmd>` | run, meter, settle, sign. Exit code is the command's, 124 if the budget ran out |
| `tickbox keys create \| list \| revoke` | agent keys |
| `tickbox verify <file \| session \| url> [--offline]` | check a receipt (and its anchor) |
| `tickbox account [--cloud]` · `tickbox whoami` | balance, deposits, funding link · your key |
| `tickbox quote <seconds>` · `tickbox receipts [--json]` | price · local receipts |
| `tickbox mcp [--max-budget 0.10]` · `tickbox mcp setup` | MCP server on stdio · client config |

Environment: `TICKBOX_CLOUD` (node URL), `TICKBOX_KEY` (use an agent key), `TICKBOX_HOME` (state dir, default `~/.tickbox`), `TICKBOX_MAX_BUDGET` (MCP cap).

## SDK

```js
import tickbox from "tickbox";

const box = await tickbox.open({ worker: "python", budget: "0.05", cloud: true });
const run = await box.exec("python3 main.py", { files: [{ path: "main.py", data: source }], outputs: ["result.csv"] });
const receipt = await box.stop();
tickbox.verifyReceipt(receipt);          // { ok: true }
await tickbox.checkAnchor(receipt, { cloud: "https://api.tickbox.cloud" });
```

## MCP tools

`tickbox_run` · `tickbox_session_open` · `tickbox_exec` · `tickbox_session_close` · `tickbox_account` · `tickbox_quote` · `tickbox_verify` · `tickbox_receipts`

Send code or a command; attach `files` (text or a local path, 512 KB per call) and name `outputs` to bring back (saved under `~/.tickbox/files/<session>/`, text up to 64 KB inline). Sessions left open are settled when the server exits.

## HTTP API

Base `https://api.tickbox.cloud`. Signed calls carry `x-tickbox-key` (SPKI, base64), `x-tickbox-ts` (ms), `x-tickbox-nonce` and `x-tickbox-sig` = ed25519 over `METHOD\nPATH\nTS\nNONCE\nsha256(body)`; stale (60 s) or replayed requests are refused.

| route | |
| --- | --- |
| `GET /v1/node` · `GET /v1/stats` | node info, limits, anchor contract · live totals and latest receipts |
| `GET /v1/account` | balance, held, deposits, sessions (or an agent key's allowance) |
| `POST /v1/sessions` `{worker, budget}` | open a box |
| `POST /v1/sessions/:id/exec` `{cmd, files?, outputs?}` | NDJSON stream: `stdout`, `stderr`, `file`, `exit` |
| `POST /v1/sessions/:id/stop` · `GET /v1/sessions/:id` | settle and get the receipt · status |
| `GET /v1/receipts/:id` · `GET /v1/receipts/:id/proof` | receipt · Merkle proof and batch |
| `GET /v1/anchors` | latest batches and their transactions |
| `POST /v1/keys` · `GET /v1/keys` · `POST /v1/keys/:id/revoke` | agent keys |

## Run your own node

A node runs strangers' code, so give it a Linux server of its own.

```sh
sudo DOMAIN=api.example.com bash deploy/install.sh     # Ubuntu 22.04/24.04
```

That sets up Docker with gVisor, Node 22, Caddy for HTTPS and the `tickbox` service. Limits live in `deploy/tickbox.service`; the ledger is SQLite in `/var/lib/tickbox`. Open sessions are refunded in full if the node restarts.

Contracts (`contracts/`, Hardhat):

```sh
cd contracts && npm ci && npx hardhat test
DEPLOYER_KEY=… OWNER=0x… npx hardhat run scripts/deploy.js --network robinhood                    # TickboxVault
DEPLOYER_KEY=… OWNER=0x… ANCHORER=0x… npx hardhat run scripts/deploy-anchor.js --network robinhood # TickboxAnchor
```

Then put `TICKBOX_VAULT`, `TICKBOX_VAULT_FROM` and `TICKBOX_ANCHOR` in the service file, write `TICKBOX_ANCHOR` and `ANCHOR_KEY` to `/etc/tickbox/anchor.env` (mode 600) and `systemctl enable --now tickbox-anchor.timer`. Credit an account by hand with `node server/main.js credit 0x… 5.00`; seal a batch right away with `node server/main.js seal`.

## Repository

```
bin/  src/     CLI, SDK, MCP server — the `tickbox` npm package, no dependencies
server/        node: API, ledger, sandbox runners, deposit watcher, anchoring
contracts/     TickboxVault, TickboxAnchor
ui/            website (Next.js)
deploy/        install script, systemd units, Caddy
brand/         logo, banners, promo videos
test/          node --test suites
```

```sh
npm test                                   # engine
cd contracts && npx hardhat test           # contracts
cd ui && npm install && npm run dev        # website on :3651 (NEXT_PUBLIC_API=http://127.0.0.1:8787)
TICKBOX_RUNNER=process node server/main.js # local dev node, no isolation, localhost only
```

## License

MIT — see [LICENSE](LICENSE).
