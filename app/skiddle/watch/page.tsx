import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "Watch Skiddle's AI race",
  description: "Skiddle's trained AI against twelve scripted skiers, live in 3D, with a panel that shows what it sees and which move it picks.",
};

export default function WatchPage() {
  return <EmbedPage slug="skiddle" tab="watch" src={EMBED.skiddleWatch} title="Skiddle's trained AI racing twelve scripted skiers" />;
}
