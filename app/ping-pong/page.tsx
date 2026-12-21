import type { Metadata } from "next";
import { EmbedPage } from "@/components/EmbedPage";
import { EMBED } from "@/lib/demos";

export const metadata: Metadata = {
  title: "Ping pong",
  description: "Play a simulated robot arm that sees the ball through two cameras. Dim the lights, throw confetti or cover a lens and see what it can take.",
};

export default function PingPongPage() {
  return <EmbedPage slug="ping-pong" tab="play" src={EMBED.pingPong} title="Ping pong against an arm that plays by eye" />;
}
