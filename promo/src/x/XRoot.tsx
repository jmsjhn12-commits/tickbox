import React from "react";
import { Composition } from "remotion";
import * as V from "./Videos";
import * as S from "./Stills";

// X content. All 1080×1080, 30 fps. Placeholders (ca, tx, mc, amount) are props:
//   npx remotion render src/index.ts X-LaunchDemo out.mp4 --props='{"ca":"0x..."}'
const sq = { width: 1080, height: 1080, fps: 30 } as const;
const still = { ...sq, durationInFrames: 1 } as const;

export const XRoot: React.FC = () => (
  <>
    <Composition id="X-Teaser" component={V.Teaser} durationInFrames={360} {...sq} />
    <Composition id="X-LaunchDemo" component={V.LaunchDemo} durationInFrames={660} {...sq} defaultProps={{ ca: "" }} />
    <Composition id="X-HowItWorks" component={V.HowItWorks} durationInFrames={450} {...sq} />
    <Composition id="X-ReceiptAnatomy" component={V.ReceiptAnatomy} durationInFrames={330} {...sq} />
    <Composition id="X-Mcp" component={V.McpVideo} durationInFrames={300} {...sq} />
    <Composition id="X-Sealed" component={V.Sealed} durationInFrames={330} {...sq} />
    <Composition id="X-PerSecond" component={V.PerSecond} durationInFrames={300} {...sq} />
    <Composition id="X-ColdStart" component={V.ColdStart} durationInFrames={210} {...sq} />
    <Composition id="X-OneLine" component={V.OneLine} durationInFrames={270} {...sq} />
    <Composition id="X-DexPaid" component={V.DexPaid} durationInFrames={300} {...sq} defaultProps={{ mc: "$20K" }} />
    <Composition id="X-Burn" component={V.Burn} durationInFrames={360} {...sq} defaultProps={{ tx: "", amount: "100%" }} />

    <Composition id="XS-PreTicking" component={S.PreTicking} {...still} />
    <Composition id="XS-PreProblem" component={S.PreProblem} {...still} />
    <Composition id="XS-PrePerSecond" component={S.PrePerSecond} {...still} />
    <Composition id="XS-PreReceipt" component={S.PreReceipt} {...still} />
    <Composition id="XS-LaunchCA" component={S.LaunchCA} {...still} defaultProps={{ ca: "" }} />
    <Composition id="XS-AfterHow" component={S.AfterHow} {...still} />
    <Composition id="XS-AfterSpec" component={S.AfterSpec} {...still} />
    <Composition id="XS-AfterMcp" component={S.AfterMcp} {...still} />
    <Composition id="XS-AfterSecurity" component={S.AfterSecurity} {...still} />
    <Composition id="XS-AfterColdStart" component={S.AfterColdStart} {...still} />
    <Composition id="XS-AfterPrice" component={S.AfterPrice} {...still} />
    <Composition id="XS-AfterQuote" component={S.AfterQuote} {...still} />
    <Composition id="XS-AfterVerify" component={S.AfterVerify} {...still} />
    <Composition id="XS-Dex" component={S.DexStill} {...still} defaultProps={{ mc: "$20K" }} />
    <Composition id="XS-Burn" component={S.BurnStill} {...still} defaultProps={{ tx: "" }} />
  </>
);
