"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { preconnect, preload } from "react-dom";
import { Arrow } from "@/components/Mark";
import { DEMOS, demoOrigin, footage, type Demo } from "@/lib/demos";

const INK = { white: "#ffffff", black: "#121212" };
/** below this width the strips lie down and stack (the same number is in globals.css) */
const STACKED = "(max-width: 759px)";

/**
 * The home page's first screen: every demo side by side. Pointing at a strip
 * opens it and starts its footage, choosing it fills the wall and then opens
 * the demo.
 *
 * The links only take up room and catch the pointer; each one snaps to its new
 * width. What moves is the pane inside it, a card as wide as the wall that the
 * next card covers. Cards slide with transforms, so nothing is laid out or
 * painted while they do.
 */
export function Wall() {
  const router = useRouter();
  const [open, setOpen] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  const touch = useRef(false);

  preload(footage(`${DEMOS[0].loop}.webp`), { as: "image", fetchPriority: "high" });
  // get a head start on the demo that is being looked at
  useEffect(() => {
    const at = demoOrigin(DEMOS[open].slug);
    if (at) preconnect(at);
  }, [open]);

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
    // how much the footage has to grow to fill the wall, ending where the demo page shows its still
    const film = e.currentTarget.querySelector<HTMLElement>(".film")!;
    const { clientWidth: w, clientHeight: h } = wall.current!;
    const size = film.offsetWidth;
    const grow = Math.max(w, h) / size;
    film.style.setProperty("--grow", String(grow));
    film.style.setProperty("--grow-x", `${(w - size) / 2}px`);
    film.style.setProperty("--grow-y", `${(size * grow - size) * (0.5 - (DEMOS[i].focusY ?? 0.5))}px`);
    setOpen(i);
    setLeaving(true);
    setTimeout(() => router.push(href), 300);
  };

  return (
    <div ref={wall} className="wall" data-leaving={leaving} style={{ "--count": DEMOS.length } as CSSProperties}>
      {DEMOS.map((d, i) => (
        <Link
          key={d.slug}
          href={`/${d.slug}`}
          className="strip"
          data-open={i === open}
          data-long={d.name.length > 11}
          data-joined={!d.name.includes(" ")}
          data-after={i > open}
          onPointerDown={(e) => (touch.current = e.pointerType === "touch")}
          onPointerEnter={(e) => e.pointerType === "mouse" && !leaving && setOpen(i)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && !leaving && setOpen(i)}
          onClick={(e) => choose(e, i, `/${d.slug}`)}
          style={
            {
              "--i": i,
              "--color": d.color,
              "--top": d.top ?? d.color,
              "--say": INK[d.ink],
              "--name": INK[d.nameInk ?? d.ink],
              "--fx": d.focus,
              "--fy": d.focusY ?? 0.5,
            } as CSSProperties
          }
        >
          <span className="pane">
            <Loop demo={d} className="film" play={i === open} />
            <span className="wash" />
            <span className="floor" />
            {/* the name is set twice, narrow and wide; opening a strip fades one into the other as it stretches */}
            <span className="name thin">
              <Name demo={d} />
            </span>
            <span className="name wide" aria-hidden="true">
              <Name demo={d} />
            </span>
            <span className="say">
              <span>{d.line}</span>
              <span className="go">
                <span>{d.action}</span>
                <Arrow size={22} />
              </span>
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function Name({ demo: d }: { demo: Demo }) {
  return d.stack.map((word) => <span key={word}>{word}</span>);
}

/**
 * A demo's footage. Only the open strip's runs, and only while it is on
 * screen: a wall of films is more than many laptops can decode smoothly.
 * It stays a still for anyone who asked for less motion or data.
 */
function Loop({ demo: d, className, play }: { demo: Demo; className?: string; play: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!play) return;
    const el = video.current!;
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // the page itself comes first: footage waits until everything else has loaded
    if (document.readyState !== "complete") {
      const later = () => setReady(true);
      window.addEventListener("load", later, { once: true });
      return () => window.removeEventListener("load", later);
    }
    el.muted = true; // React leaves the attribute out of server HTML, and only muted video may start itself
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      el.pause();
    };
  }, [play, ready]);
  return (
    <video ref={video} className={className} poster={footage(`${d.loop}.webp`)} muted loop playsInline preload="none" width={1600} height={1600} aria-hidden="true" tabIndex={-1}>
      <source src={footage(`${d.loop}.av1.mp4`)} type='video/mp4; codecs="av01.0.12M.08"' />
      <source src={footage(`${d.loop}.mp4`)} type="video/mp4" />
    </video>
  );
}
