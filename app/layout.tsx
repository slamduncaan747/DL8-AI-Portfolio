import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SITE } from "@/lib/site";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const title = "Duncan Larzelere: AI built from scratch";
const description =
  "Machine learning projects you can use in the browser: a diffusion model that writes melodies from a line you draw, and a poker AI that adapts to how you play.";

export const metadata: Metadata = {
  metadataBase: new URL("https://dl8ai.com"),
  title: { default: title, template: "%s · Duncan Larzelere" },
  description,
  authors: [{ name: SITE.author, url: "https://dl8ai.com" }],
  openGraph: { title, description, url: "https://dl8ai.com", siteName: SITE.name, type: "website" },
  twitter: { card: "summary_large_image", creator: "@duncanlarz" },
};

export const viewport: Viewport = { themeColor: "#2036cf" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`} data-scroll-behavior="smooth">
      <body>
        <Navigation />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
