import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "BaristaBench",
  description: "A robotics benchmark and reinforcement learning environment: a two-armed robot, a full espresso bar and customers who order out loud. Watch a latte being made or drive the arm yourself.",
};

export default async function BaristaBenchPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <EmbedPage slug="barista-bench" tab="bar" src={`${EMBED.baristaBench}${view === "drive" ? "#drive" : ""}`} title="BaristaBench, a robot behind a coffee bar" />;
}
