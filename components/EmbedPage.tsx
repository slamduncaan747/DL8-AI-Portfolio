import { DemoBar } from "@/components/DemoBar";
import { Stage } from "@/components/Stage";
import { demo } from "@/lib/demos";

/** A page that is one of the embedded demos under its bar. */
export function EmbedPage({ slug, tab, src, title, allow = "fullscreen; autoplay; gamepad", room }: { slug: string; tab: string; src: string; title: string; allow?: string; room?: number }) {
  const d = demo(slug);
  return <Stage demo={d} src={src} title={title} allow={allow} room={room} bar={<DemoBar demo={d} active={tab} />} />;
}
