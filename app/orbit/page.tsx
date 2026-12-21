import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "Orbit",
  description: "A music studio in the browser: type or say what you want to hear, then grab the notes and move them.",
};

export default function OrbitPage() {
  return <EmbedPage slug="orbit" tab="studio" src={EMBED.orbit} title="Orbit, a music studio" allow="autoplay; microphone; clipboard-write; fullscreen" />;
}
