"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import steps from "@/lib/data/barista-steps.json";
import { footage } from "@/lib/demos";

/** how long each step lasts in the film, in seconds (scripts/barista-film) */
const LENGTHS = [3, 2.5, 2.5, 3, 3.5, 3, 3, 3, 3.5, 2.5, 4];
const STARTS = LENGTHS.map((_, i) => LENGTHS.slice(0, i).reduce((a, b) => a + b, 0));
const TITLES = ["Take the order", "Set the grinder", "Grind", "Tamp", "Lock it in", "Pull the shot", "Get the milk", "Steam", "Pour", "Add syrup", "Serve"];
const stepAt = (t: number) => Math.max(0, STARTS.findLastIndex((s) => t >= s - 0.02));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * One latte from BaristaBench in eleven steps: recorded simulator motion, with
 * the command behind each step and what the robot sensed after it. The steps
 * are the controls, and the film runs through them while it is in view.
 */
export function LatteSteps() {
  const video = useRef<HTMLVideoElement>(null);
  const bars = useRef<HTMLDivElement>(null);
  const wanted = useRef(true);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const step = steps[at];

  useEffect(() => {
    const el = video.current!;
    let raf = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) wanted.current = false;
    const follow = () => {
      const i = stepAt(el.currentTime);
      setAt(i);
      const fill = bars.current!.children[i].firstElementChild as HTMLElement;
      fill.style.transform = `scaleX(${Math.min(1, (el.currentTime - STARTS[i]) / LENGTHS[i])})`;
      raf = el.paused ? 0 : requestAnimationFrame(follow);
    };
    const started = () => {
      setPlaying(true);
      if (!raf) raf = requestAnimationFrame(follow);
    };
    const stopped = () => setPlaying(false);
    el.addEventListener("play", started);
    el.addEventListener("pause", stopped);
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) el.pause();
        else if (wanted.current) el.play().catch(() => {});
      },
      { threshold: 0.25 },
    );
    seen.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      el.removeEventListener("play", started);
      el.removeEventListener("pause", stopped);
    };
  }, []);

  const pick = (i: number) => {
    const el = video.current!;
    el.currentTime = STARTS[i] + 0.01;
    setAt(i);
    if (wanted.current) el.play().catch(() => {});
  };
  const toggle = () => {
    const el = video.current!;
    wanted.current = el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const heard = step.sounds.map((s) => s.replace(/^voice .*?: /, "")).join(", ");
  return (
    <div className="container mt-10">
      <div className="relative">
        <video ref={video} className="aspect-[4/3] w-full bg-[#4a2c1d] object-cover sm:aspect-[2/1]" poster={footage("barista-steps.webp")} muted loop playsInline preload="none" aria-label="A two-armed robot makes a latte at an espresso bar, from the order to the table">
          <source src={footage("barista-steps.av1.mp4")} type='video/mp4; codecs="av01.0.08M.08"' />
          <source src={footage("barista-steps.mp4")} type="video/mp4" />
        </video>
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="absolute bottom-0 left-0 flex h-14 w-14 items-center justify-center bg-[#160b07] text-white">
          <svg width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            {playing ? <path d="M3 2h4v14H3zM11 2h4v14h-4z" /> : <path d="M4 1.5v15L16.5 9z" />}
          </svg>
        </button>
      </div>

      <div ref={bars} role="group" aria-label="Steps" className="grid grid-cols-3 gap-px bg-[#160b07] sm:grid-cols-6 lg:grid-cols-11">
        {TITLES.map((title, i) => (
          <button
            key={title}
            type="button"
            aria-pressed={i === at}
            onClick={() => pick(i)}
            className={`relative min-h-[52px] overflow-hidden px-2 text-[15px] font-[620] leading-tight text-white ${i === at ? "bg-[#5a3018]" : "bg-[#24130c] hover:bg-[#3a2015]"}`}
          >
            <span className="absolute inset-0 origin-left bg-[#8f5628]" style={{ transform: "scaleX(0)", visibility: i === at ? "visible" : "hidden" } as CSSProperties} />
            <span className="relative">{title}</span>
          </button>
        ))}
        {/* fills the last row on phones and tablets */}
        <span className="bg-[#24130c] lg:hidden" aria-hidden="true" />
      </div>

      <div className="mt-8 grid gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h3>Sent to the robot</h3>
          <pre className="mt-2 min-h-[8.4em] whitespace-pre-wrap font-mono text-[15px] leading-[1.6] [overflow-wrap:anywhere] sm:min-h-[3.2em]">{step.sent.replaceAll(": ", ":\u00a0")}</pre>
        </div>
        <div className="min-h-[7em] lg:min-h-0">
          <h3>What it senses next</h3>
          <p className="mt-2">
            {heard ? (heard.endsWith('"') ? `Hears ${heard} ` : `Hears a ${heard}. `) : ""}
            {step.force >= 20 ? `Grips with ${Math.round(step.force)} N.` : heard ? "" : "Three new camera images."}
          </p>
          <p className="mt-1 text-[16px]">{clock(step.time)} on the shift clock</p>
        </div>
      </div>
      <p className="mt-6 max-w-[72ch] text-[16px]">
        Recorded from the simulator and sped up. The robot here follows my scripted expert, which got 29 of 30 drinks right on bars it wasn&rsquo;t tuned on. An AI model sends the same kind of command, working from camera images. None has been scored yet.
      </p>
    </div>
  );
}
