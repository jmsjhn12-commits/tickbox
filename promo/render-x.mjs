// Renders the X content kit into ../content/x/<phase>/.
//   node render-x.mjs                 all stills + all videos
//   node render-x.mjs stills          only PNGs
//   node render-x.mjs videos          only MP4s
//   node render-x.mjs X-LaunchDemo    one item by id
// Placeholders: set env CA, BURN_TX, MC, BURN_AMOUNT, e.g. (PowerShell)
//   $env:CA="0xabc..."; node render-x.mjs X-LaunchDemo XS-LaunchCA
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("../content/x");
const ca = process.env.CA || "", tx = process.env.BURN_TX || "", mc = process.env.MC || "$20K", amount = process.env.BURN_AMOUNT || "100%";

const STILLS = [
  ["XS-PreTicking", "01-prelaunch", "pre-01-something-is-ticking.png"],
  ["XS-PreProblem", "01-prelaunch", "pre-02-where-does-it-run.png"],
  ["XS-PrePerSecond", "01-prelaunch", "pre-03-pay-for-seconds.png"],
  ["XS-PreReceipt", "01-prelaunch", "pre-04-every-run-a-receipt.png"],
  ["XS-LaunchCA", "02-launch-ca", "launch-ca-card.png", { ca }],
  ["XS-AfterHow", "03-afterlaunch", "after-01-how-it-works.png"],
  ["XS-AfterSpec", "03-afterlaunch", "after-02-spec-sheet.png"],
  ["XS-AfterMcp", "03-afterlaunch", "after-03-mcp.png"],
  ["XS-AfterSecurity", "03-afterlaunch", "after-04-sealed-by-default.png"],
  ["XS-AfterColdStart", "03-afterlaunch", "after-05-643ms.png"],
  ["XS-AfterPrice", "03-afterlaunch", "after-06-price.png"],
  ["XS-AfterQuote", "03-afterlaunch", "after-07-quote.png"],
  ["XS-AfterVerify", "03-afterlaunch", "after-08-verify.png"],
  ["XS-Dex", "04-dexpaid-20k", "dex-20k.png", { mc }],
  ["XS-Burn", "05-burn", "burn-card.png", { tx }],
];
const VIDEOS = [
  ["X-Teaser", "01-prelaunch", "pre-teaser.mp4"],
  ["X-LaunchDemo", "02-launch-ca", "launch-demo-ca.mp4", { ca }],
  ["X-HowItWorks", "03-afterlaunch", "after-v01-how-it-works.mp4"],
  ["X-OneLine", "03-afterlaunch", "after-v02-one-line.mp4"],
  ["X-ReceiptAnatomy", "03-afterlaunch", "after-v03-receipt.mp4"],
  ["X-Mcp", "03-afterlaunch", "after-v04-mcp.mp4"],
  ["X-Sealed", "03-afterlaunch", "after-v05-sealed.mp4"],
  ["X-PerSecond", "03-afterlaunch", "after-v06-per-second.mp4"],
  ["X-ColdStart", "03-afterlaunch", "after-v07-643ms.mp4"],
  ["X-DexPaid", "04-dexpaid-20k", "dex-20k.mp4", { mc }],
  ["X-Burn", "05-burn", "burn.mp4", { tx, amount }],
];

const args = process.argv.slice(2);
const pick = (list, kind) => list.filter(([id]) => !args.length || args.includes(kind) || args.includes(id));
const stills = pick(STILLS, "stills"), videos = pick(VIDEOS, "videos");

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const [id, dir, file, props = {}] of stills) {
  mkdirSync(path.join(OUT, dir), { recursive: true });
  const composition = await selectComposition({ serveUrl, id, inputProps: props });
  await renderStill({ composition, serveUrl, output: path.join(OUT, dir, file), inputProps: props, frame: 0 });
  console.log("png", dir + "/" + file);
}
for (const [id, dir, file, props = {}] of videos) {
  mkdirSync(path.join(OUT, dir), { recursive: true });
  const composition = await selectComposition({ serveUrl, id, inputProps: props });
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, pixelFormat: "yuv420p", concurrency: 2, outputLocation: path.join(OUT, dir, file), inputProps: props });
  console.log("mp4", dir + "/" + file);
}
