"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { footage, type Demo } from "@/lib/demos";

interface StageProps {
  demo: Demo;
  src: string;
  title: string;
  allow?: string;
  bar: ReactNode;
  /** the color behind the app, if it isn't the demo's own */
  tint?: string;
  frameRef?: Ref<HTMLIFrameElement>;
}

/**
 * A demo that is its own app, filling the page under the bar. Its still and
 * color cover the frame until it has loaded, so the strip chosen on the wall
 * turns into the demo without a blank page between.
 */
export function Stage({ demo: d, src, title, allow, bar, tint, frameRef }: StageProps) {
  const [loaded, setLoaded] = useState(false);
  const [covered, setCovered] = useState(true);
  const holder = useRef<HTMLDivElement>(null);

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
        <iframe ref={frameRef} title={title} allow={allow} allowFullScreen onLoad={(e) => e.currentTarget.getAttribute("src") && setLoaded(true)} className="block h-full w-full border-0" />
        {covered && (
          <div
            aria-hidden={loaded}
            onTransitionEnd={() => setCovered(false)}
            className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${loaded ? "opacity-0" : ""} ${d.ink === "white" ? "text-white" : "text-[#121212]"}`}
            style={{ background: d.color } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a small still that is already in the cache from the wall */}
            <img src={footage(`${d.loop}.webp`)} alt="" className="h-full w-full object-cover" style={{ objectPosition: `50% ${(d.focusY ?? 0.5) * 100}%` }} />
            <p role="status" className="absolute inset-x-0 bottom-0 px-6 pb-6 pt-24 text-[19px] font-[600]" style={{ background: `linear-gradient(to top, ${d.color}, transparent)` }}>
              {loaded ? "" : `Loading ${d.name}`}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
