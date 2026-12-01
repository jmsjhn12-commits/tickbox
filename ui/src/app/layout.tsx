import type { Metadata, Viewport } from "next";
import { Outfit, DM_Mono } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/motion/SmoothScroll";

const sans = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-dm-mono", display: "swap" });

const title = "Tickbox · Per-second compute for agents";
const description = "Rent a sealed Linux sandbox by the second, pay in USDG on Robinhood Chain, and get a signed receipt for every session.";

export const metadata: Metadata = {
  metadataBase: new URL("https://tickbox.cloud"),
  title, description,
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/favicon-16.png", sizes: "16x16", type: "image/png" }, { url: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  openGraph: { title, description: "Pay only for the seconds your agent runs. Every session ends in a signed receipt.", type: "website", siteName: "Tickbox",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Tickbox — Compute that ticks by the second." }] },
  twitter: { card: "summary_large_image", site: "@tickboxcloud", creator: "@tickboxcloud", title, description, images: ["/og.png"] },
};
export const viewport: Viewport = { themeColor: "#EDEDED", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <noscript><style>{".intro-overlay{display:none!important}"}</style></noscript>
        <SmoothScroll />{children}
      </body>
    </html>
  );
}
