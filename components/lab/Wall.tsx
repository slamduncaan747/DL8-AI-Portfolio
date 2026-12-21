"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Arrow } from "@/components/Mark";
import { DEMOS, type Demo } from "@/lib/demos";

const INK = { white: "#ffffff", black: "#121212" };
/** below this width the strips lie down and stack (the same number is in globals.css) */
const STACKED = "(max-width: 759px)";

/**
 * The home page's first screen: every demo running side by side. Pointing at a
 * strip opens it, choosing it fills the wall and then opens the demo.
 */
export function Wall() {
  const router = useRouter();
  const [open, setOpen] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  const touch = useRef(false);

  // On a phone the strip a third of the way down the screen counts as the open one.
  useEffect(() => {
    const strips = [...wall.current!.children];
    const middle = new IntersectionObserver(
      (entries) => {
        if (!matchMedia(STACKED).matches) return;
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setOpen(strips.indexOf(hit.target));
      },
      { rootMargin: "-34% 0px -65% 0px" },
    );
    strips.forEach((s) => middle.observe(s));
    return () => middle.disconnect();
  }, []);

  const choose = (e: MouseEvent, i: number, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || leaving) return;
    if (matchMedia(STACKED).matches) return;
    // the first tap on a touch screen opens the strip, as pointing at it would
    if (touch.current && i !== open) {
      e.preventDefault();
      setOpen(i);
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    setOpen(i);
    setLeaving(true);
    setTimeout(() => router.push(href), 380);
  };

  return (
    <div ref={wall} className="wall" data-leaving={leaving} style={{ "--count": DEMOS.length } as CSSProperties}>
      {DEMOS.map((d, i) => (
        <Link
          key={d.slug}
          href={`/${d.slug}`}
          className="strip"
          data-open={i === open}
          onPointerDown={(e) => (touch.current = e.pointerType === "touch")}
          onPointerEnter={(e) => e.pointerType === "mouse" && !leaving && setOpen(i)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && !leaving && setOpen(i)}
          onClick={(e) => choose(e, i, `/${d.slug}`)}
          style={
            {
              "--color": d.color,
              "--top": d.top ?? d.color,
              "--say": INK[d.ink],
              "--name": INK[d.nameInk ?? d.ink],
              "--fx": d.focus,
              "--fy": d.focusY ?? 0.5,
            } as CSSProperties
          }
        >
          <Loop demo={d} className="film" eager={i === 0} />
          <span className="wash" />
          <span className="floor" />
          <span className="name">
            {d.stack.map((word) => (
              <span key={word}>{word}</span>
            ))}
          </span>
          <span className="say">
            <span>{d.line}</span>
            <span className="go">
              <span>{d.action}</span>
              <Arrow size={22} />
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** A demo's footage: plays while it is on screen, and stays a still for anyone who asked for less motion or data. */
export function Loop({ demo: d, className, eager }: { demo: Demo; className?: string; eager?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = video.current!;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.muted = true; // React leaves the attribute out of server HTML, and only muted video may start itself
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const src = `/loops/${d.loop}`;
  return (
    <video ref={video} className={className} poster={`${src}.webp`} muted loop playsInline preload={eager ? "auto" : "none"} width={1080} height={1080} aria-hidden="true" tabIndex={-1}>
      <source src={`${src}.mp4`} type='video/mp4; codecs="avc1.640028"' />
      <source src={`${src}.webm`} type='video/webm; codecs="vp9"' />
    </video>
  );
}
