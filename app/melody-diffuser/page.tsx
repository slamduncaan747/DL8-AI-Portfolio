import { Demo } from "@/components/melody-diffuser/Demo";
import { decodeGestures } from "@/lib/gestures";

export default async function MelodyDiffuserPage({ searchParams }: { searchParams: Promise<{ g?: string | string[] }> }) {
  const { g } = await searchParams;
  return <Demo initialTokens={decodeGestures(typeof g === "string" ? g : undefined)} />;
}
