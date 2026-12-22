import type { Metadata, Viewport } from "next";
import { Anybody, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";

/** The names on the wall: one typeface that runs from very narrow to very wide. */
const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  preload: false,
});

const title = "Duncan Larzelere | Machine learning and software";
const description =
  "Machine learning projects by Duncan Larzelere, honors mathematics and computer science at the University of Michigan. Reinforcement learning, diffusion models and the apps around them, all running in the browser.";

export const metadata: Metadata = {
  metadataBase: new URL("https://dl8ai.com"),
  title: { default: title, template: `%s | ${SITE.name}` },
  description,
  authors: [{ name: SITE.author, url: "https://dl8ai.com" }],
  openGraph: { title, description, url: "https://dl8ai.com", siteName: SITE.name, type: "website" },
  twitter: { card: "summary_large_image", creator: "@duncanlarz" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anybody.variable} ${instrument.variable} ${mono.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
