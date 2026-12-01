import React from "react";
import { Composition, Still, AbsoluteFill } from "remotion";
import { Promo, PROMO_FRAMES } from "./Promo";
import { CubeMark, Wordmark } from "./Logo";
import { sans, C } from "./fonts";
import { XBannerV2, WordmarkOutfit } from "./Banner";
import { XRoot } from "./x/XRoot";

const Mark: React.FC<{ tone: "light" | "dark" }> = ({ tone }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}><CubeMark size={940} tone={tone} id="mk" /></AbsoluteFill>
);

const AppIcon: React.FC<{ bg: string; tone: "light" | "dark"; round?: boolean }> = ({ bg, tone, round }) => (
  <AbsoluteFill style={{ background: bg, borderRadius: round ? "22%" : 0, alignItems: "center", justifyContent: "center" }}>
    <div style={{ filter: "drop-shadow(0 34px 50px rgba(0,0,0,.28))" }}><CubeMark size={680} tone={tone} id="ic" /></div>
  </AbsoluteFill>
);

const WordmarkStill: React.FC<{ tone: "light" | "dark" }> = ({ tone }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
    <Wordmark height={300} font={sans} tone={tone} color={tone === "light" ? C.ink : "#FFFFFF"} />
  </AbsoluteFill>
);

const Banner: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 80% 30%, #FFFFFF 0%, ${C.bg} 60%)`, padding: "0 110px", justifyContent: "center", fontFamily: sans }}>
    <div style={{ position: "absolute", right: 110, top: 70, filter: "drop-shadow(0 30px 40px rgba(0,0,0,.18))" }}><CubeMark size={360} id="bn" /></div>
    <div style={{ fontWeight: 700, fontSize: 92, letterSpacing: "-0.035em", color: C.ink, lineHeight: 1 }}>Compute that ticks</div>
    <div style={{ fontWeight: 700, fontSize: 92, letterSpacing: "-0.035em", color: "#8A8A8A", lineHeight: 1.1 }}>by the second.</div>
    <div style={{ marginTop: 28, fontSize: 30, color: C.sub }}>Sealed sandboxes for agents · signed receipts · tickbox.cloud</div>
  </AbsoluteFill>
);

const Chip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ padding: "11px 18px", borderRadius: 999, background: "#FFFFFF", boxShadow: "0 1px 2px rgba(0,0,0,.05), 0 8px 24px rgba(0,0,0,.07)", fontSize: 21, fontWeight: 600, color: C.ink }}>{children}</div>
);

// GitHub social preview / README banner (1280x640)
const Social: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 78% 40%, #FFFFFF 0%, ${C.bg} 62%)`, fontFamily: sans, padding: "0 90px", justifyContent: "center" }}>
    <div style={{ position: "absolute", right: 70, top: 120, filter: "drop-shadow(0 40px 50px rgba(0,0,0,.20))" }}><CubeMark size={400} id="so" /></div>
    <Wordmark height={110} font={sans} />
    <div style={{ marginTop: 34, fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", lineHeight: 1.05, color: C.ink }}>Compute that ticks</div>
    <div style={{ fontWeight: 700, fontSize: 64, letterSpacing: "-0.035em", lineHeight: 1.1, color: "#8A8A8A" }}>by the second.</div>
    <div style={{ display: "flex", gap: 14, marginTop: 40, flexWrap: "nowrap", maxWidth: 820 }}>
      <Chip>Sealed sandboxes</Chip><Chip>Agent keys</Chip><Chip>Receipts on chain</Chip><Chip>MCP ready</Chip>
    </div>
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Promo" component={Promo} durationInFrames={PROMO_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="PromoSquare" component={Promo} durationInFrames={PROMO_FRAMES} fps={30} width={1080} height={1080} />
    <Still id="MarkLight" component={() => <Mark tone="light" />} width={1024} height={1024} />
    <Still id="IconBlack" component={() => <AppIcon bg="#0F0F0F" tone="dark" />} width={1024} height={1024} />
    <Still id="IconLight" component={() => <AppIcon bg="#EDEDED" tone="light" />} width={1024} height={1024} />
    <Still id="WordmarkLight" component={() => <WordmarkStill tone="light" />} width={1600} height={480} />
    <Still id="WordmarkDark" component={() => <WordmarkStill tone="dark" />} width={1600} height={480} />
    <Still id="XBanner" component={Banner} width={1500} height={500} />
    <Still id="Social" component={Social} width={1280} height={640} />
    <Still id="XBannerV2" component={XBannerV2} width={1500} height={500} />
    <Still id="WordmarkOutfitLight" component={() => <WordmarkOutfit tone="light" />} width={1600} height={480} />
    <XRoot />
    <Still id="WordmarkOutfitDark" component={() => <WordmarkOutfit tone="dark" />} width={1600} height={480} />
  </>
);
