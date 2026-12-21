"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import type { Demo } from "@/lib/demos";

interface StageProps {
  demo: Demo;
  src: string;
  title: string;
  allow?: string;
  bar: ReactNode;
  /** the color behind the app, if it isn't the demo's own */
  tint?: string;
  /** the height in pixels the app needs; on a shorter screen it is drawn at that height and scaled to fit */
  room?: number;
  frameRef?: Ref<HTMLIFrameElement>;
}

/**
 * A demo that is its own app, filling the page under the bar. Its still and
 * color cover the frame until it has loaded, so the strip chosen on the wall
 * turns into the demo without a blank page between.
 */
export function Stage({ demo: d, src, title, allow, bar, tint, room = 0, frameRef }: StageProps) {
  const [loaded, setLoaded] = useState(false);
  const [scale, setScale] = useState(1);
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!room) return;
    const size = new ResizeObserver(([e]) => setScale(Math.max(0.6, Math.min(1, e.contentRect.height / room))));
    size.observe(holder.current!);
    return () => size.disconnect();
  }, [room]);

  // The address is set here and not in the HTML, so the load event can't fire before there is anyone to hear it.
  useEffect(() => {
    const frame = holder.current!.querySelector("iframe")!;
    if (frame.getAttribute("src") !== src) frame.src = src;
    // a slow connection should see the app appear piece by piece, not a cover
    const enough = setTimeout(() => setLoaded(true), 9000);
    return () => clearTimeout(enough);
  }, [src]);

  return (
    <div className="flex h-dvh flex-col">
      {bar}
      <main ref={holder} className="relative min-h-0 flex-1 overflow-hidden" style={{ background: tint ?? d.color }}>
        <h1 className="sr-only">{title}</h1>
        <iframe ref={frameRef} title={title} allow={allow} allowFullScreen onLoad={(e) => e.currentTarget.getAttribute("src") && setLoaded(true)} className="block origin-top-left border-0" style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }} />
        <div
          aria-hidden={loaded}
          className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${loaded ? "opacity-0" : ""} ${d.ink === "white" ? "text-white" : "text-[#121212]"}`}
          style={{ background: d.color } as CSSProperties}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a small still that is already in the cache from the wall */}
          <img src={`/loops/${d.loop}.webp`} alt="" className="h-full w-full object-cover" style={{ objectPosition: `50% ${(d.focusY ?? 0.5) * 100}%` }} />
          <p role="status" className="absolute inset-x-0 bottom-0 px-6 pb-6 pt-24 text-[19px] font-[600]" style={{ background: `linear-gradient(to top, ${d.color}, transparent)` }}>
            {loaded ? "" : `Loading ${d.name}`}
          </p>
        </div>
      </main>
    </div>
  );
}
