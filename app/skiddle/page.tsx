import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "Skiddle",
  description: "A downhill ski racer in the browser with a new track every day, scripted rivals and an AI trained with reinforcement learning.",
};

export default function SkiddlePage() {
  return <EmbedPage slug="skiddle" tab="race" src={EMBED.skiddle} title="Skiddle, a downhill ski racer" room={1000} />;
}
