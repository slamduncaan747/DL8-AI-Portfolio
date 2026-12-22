"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import data from "@/lib/data/ping-pong-sight.json";

type Test = keyof typeof data;

const TESTS: Record<Test, { label: string; axis: string; tick: (x: number) => string; at: (x: number) => string; start: number; end: number }> = {
  light: {
    label: "Dim the lights",
    axis: "Light in the hall",
    tick: (x) => `${+(x * 100).toFixed(1)}%`,
    at: (x) => (x === 1 ? "with the lights on" : `with ${+(x * 100).toFixed(1)}% of the light`),
    start: 0,
    end: 5,
  },
  confetti: {
    label: "Throw confetti",
    axis: "Pieces of confetti in the air",
    tick: (x) => String(x),
    at: (x) => (x ? `with ${x} pieces of confetti in the air` : "with clear air"),
    start: 0,
    end: 4,
  },
};
const pct = (v: number) => `${Math.round(v * 100)}%`;

/**
 * How many hard balls the arm returns as its view gets worse. The bars are the
 * controls: each one shows what the arm's left camera saw at that setting.
 * Measured in the real game by the ping-pong repo (site/public/data/performance.json).
 */
export function SightTest() {
  const [test, setTest] = useState<Test>("light");
  const [at, setAt] = useState(TESTS.light.start);
  const root = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const t = TESTS[test];
  const points = data[test];
  const p = points[at];

  // the first time it comes into view, the lights go down by themselves
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        if (still) return void (touched.current || setAt(TESTS.light.end));
        let i = 0;
        timer = setInterval(() => {
          if (touched.current || i >= TESTS.light.end) return clearInterval(timer);
          setAt(++i);
        }, 520);
      },
      { threshold: 0.6 },
    );
    seen.observe(root.current!);
    return () => {
      seen.disconnect();
      clearInterval(timer);
    };
  }, []);

  const pick = (next: Test, i: number) => {
    touched.current = true;
    setTest(next);
    setAt(i);
  };

  return (
    <div ref={root} className="container mt-10 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)] lg:items-end">
      <figure>
        <div className="relative aspect-video w-full bg-black">
          {/* every setting is stacked here, so a change is a cut with no loading */}
          {points.map((q, i) => (
            <Image
              key={`${test}${q.x}`}
              src={`/see/${test}_${q.x}.jpg`}
              alt={i === at ? `The table, the far arm and the arm's own paddle, ${t.at(q.x)}` : ""}
              width={320}
              height={180}
              unoptimized
              className="absolute inset-0 h-full w-full transition-opacity duration-200"
              style={{ opacity: i === at ? 1 : 0 }}
            />
          ))}
        </div>
        <figcaption className="mt-3 text-[16px]">What the arm&rsquo;s left camera sees. It gets 320 by 180 pixels, 40 milliseconds late.</figcaption>
      </figure>

      <div>
        <div role="radiogroup" aria-label="How to make it harder to see" className="choices" style={{ "--on": "#fff", "--on-ink": "#121212" } as React.CSSProperties}>
          {(Object.keys(TESTS) as Test[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={k === test} onClick={() => k !== test && pick(k, TESTS[k].end)}>
              {TESTS[k].label}
            </button>
          ))}
        </div>
        <p className="mt-7 flex flex-wrap items-end gap-x-5 gap-y-1" aria-live="polite">
          <span className="min-w-[2.35em] font-display text-[clamp(4rem,7.6vw,7rem)] font-[760] leading-[0.82] tracking-[-0.04em] [font-stretch:120%]">{pct(p.ret)}</span>
          <span className="max-w-[27ch] text-[18px] leading-snug">
            of hard balls returned {t.at(p.x)}. Its guess at the ball&rsquo;s position is typically {+p.cm.toPrecision(2)} cm off.
          </span>
        </p>
        <div role="radiogroup" aria-label={`Hard balls returned, by ${t.axis.toLowerCase()}`} className="mt-7 flex h-[190px] gap-1.5 sm:gap-2">
          {points.map((q, i) => (
            <button
              key={q.x}
              type="button"
              role="radio"
              aria-checked={i === at}
              aria-label={`${pct(q.ret)} returned ${t.at(q.x)}`}
              onClick={() => pick(test, i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && pick(test, i)}
              className="group flex min-w-0 flex-1 flex-col"
            >
              <span className="flex min-h-0 w-full flex-1 items-end bg-black/15">
                <span
                  className={`block h-full w-full origin-bottom transition-[transform,background-color] duration-300 motion-reduce:transition-none ${i === at ? "bg-white" : "bg-white/50 group-hover:bg-white/70"}`}
                  style={{ transform: `scaleY(${q.ret})` }}
                />
              </span>
              <span className={`mt-2 w-full text-center text-[14.5px] leading-none tabular-nums ${i === at ? "font-[700]" : ""}`}>{t.tick(q.x)}</span>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[15.5px]">{t.axis}. About 100 balls at each setting.</p>
      </div>
    </div>
  );
}
