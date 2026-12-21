import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "Skiddle",
  description: "A daily ski race in the browser: three new tracks every day, and an AI trained with reinforcement learning to race against.",
};

export default function SkiddlePage() {
  return <EmbedPage slug="skiddle" tab="race" src={EMBED.skiddle} title="Skiddle, a daily ski race" />;
}
