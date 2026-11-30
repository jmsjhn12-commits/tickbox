import { loadFont as loadInter } from "@remotion/google-fonts/InterTight";
import { loadFont as loadMono } from "@remotion/google-fonts/GeistMono";

export const sans = loadInter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily;

export const C = { bg: "#EDEDED", card: "#FFFFFF", ink: "#111111", sub: "#6B6B6B", line: "#E4E4E4", green: "#22A06B", soft: "#F5F5F5" };
export const shadow = "0 1px 2px rgba(0,0,0,.04), 0 18px 48px rgba(0,0,0,.08)";
