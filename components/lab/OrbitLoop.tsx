"use client";

import { useEffect, useRef } from "react";
import { footage } from "@/lib/demos";

const WAYS = [
  { title: "Type or say it", detail: "Ask for a style, a tempo or a new part, or pick one of the suggestions. Simple requests are read in the page, so they work straight away." },
  { title: "Sing or whistle it", detail: "Orbit follows your pitch, turns it into notes you can correct, and plays them on any instrument." },
  { title: "Build it up", detail: "Add one instrument at a time. Each new part is fitted to the chords and beat already playing." },
];

/** Orbit playing a song, beside the ways to build one. The footage plays only while it is in view. */
export function OrbitLoop() {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = video.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => {});
      else el.pause();
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <div className="container mt-10 grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <video ref={video} className="aspect-square w-full max-w-[720px] object-cover" poster={footage("orbit.webp")} muted loop playsInline preload="none" aria-label="Orbit playing a song: the song is a spinning disc, each band of grooves is an instrument and each mark is a note">
        <source src={footage("orbit.av1.mp4")} type='video/mp4; codecs="av01.0.12M.08"' />
        <source src={footage("orbit.mp4")} type="video/mp4" />
      </video>
      <ul className="border-t border-white/25">
        {WAYS.map((w) => (
          <li key={w.title} className="border-b border-white/25 py-6">
            <h3>{w.title}</h3>
            <p className="mt-2 text-white/80">{w.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
