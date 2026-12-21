"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { encodeGestures, STEPS, tokensFromCurve } from "@/lib/gestures";
import { parseTokens, type StepNote } from "@/lib/notes";
import { SAMPLE_GESTURES, SAMPLE_MELODY } from "@/lib/melody-sample";

const SHAPES: Array<{ name: string; at: (x: number) => number }> = [
  { name: "Arch", at: (x) => 0.86 - 0.72 * Math.sin(Math.PI * x) },
  { name: "Climb", at: (x) => 0.88 - 0.76 * x + 0.07 * Math.sin(x * Math.PI * 8) },
  { name: "Waves", at: (x) => 0.5 - 0.34 * Math.sin(x * Math.PI * 4) },
];

const clamp = (v: number) => Math.max(0.04, Math.min(0.96, v));

/**
 * The sample run, on one scale. Gestures only say up or down in three sizes,
 * so the line uses the average jump each size stands for in this melody.
 */
const sample = (() => {
  const notes = parseTokens(SAMPLE_MELODY);
  const jumps: number[][] = SAMPLE_GESTURES.map(() => []);
  notes.forEach((n, i) => i && jumps[SAMPLE_GESTURES[n.start]].push(n.pitch - notes[i - 1].pitch));
  const size = jumps.map((j) => (j.length ? j.reduce((a, b) => a + b, 0) / j.length : 0));
  let h = 0;
  const line = SAMPLE_GESTURES.map((g, i) => (i <= notes[0].start ? 0 : (h += size[g])));
  const shift = notes.reduce((a, n) => a + n.pitch - line[n.start], 0) / notes.length;
  const all = [...notes.map((n) => n.pitch), ...line.map((v) => v + shift)];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const y = (pitch: number) => 0.1 + ((hi - pitch) / (hi - lo)) * 0.8;
  return { line: line.map((v) => y(v + shift)), notes: notes.map((n) => ({ ...n, y: y(n.pitch) })) };
})();

/**
 * Draw one line across four bars and watch it become the 64 gesture tokens
 * the model is conditioned on. Until something is drawn it shows a real run:
 * the gestures that went in and the notes that came back.
 */
export function ContourPad({ onGenerate }: { onGenerate?: (tokens: number[]) => void }) {
  const router = useRouter();
  const pad = useRef<HTMLDivElement>(null);
  const last = useRef<{ i: number; y: number } | null>(null);
  const [line, setLine] = useState<number[] | null>(null);
  const tokens = useMemo(() => (line ? tokensFromCurve(line) : SAMPLE_GESTURES), [line]);

  const read = (e: React.PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    return {
      i: Math.max(0, Math.min(STEPS - 1, Math.floor(((e.clientX - r.left) / r.width) * STEPS))),
      y: clamp((e.clientY - r.top) / r.height),
    };
  };
  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = read(e);
    setLine(new Array(STEPS).fill(last.current.y));
  };
  const move = (e: React.PointerEvent) => {
    const from = last.current;
    if (!from) return;
    const to = read(e);
    last.current = to;
    setLine((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      const n = Math.abs(to.i - from.i);
      for (let k = 0; k <= n; k++) next[from.i + Math.sign(to.i - from.i) * k] = n ? from.y + ((to.y - from.y) * k) / n : to.y;
      // whatever has not been drawn yet carries on level
      if (to.i >= from.i) for (let i = to.i + 1; i < STEPS; i++) next[i] = to.y;
      return next;
    });
  };
  const up = () => (last.current = null);

  const generate = () => {
    if (onGenerate) onGenerate(tokens);
    else router.push(`/melody-diffuser?g=${encodeGestures(tokens)}`);
  };

  const path = (line ?? sample.line).map((y, i) => `${((i + 0.5) / STEPS) * 100},${y * 100}`).join(" ");

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)]">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-5">
        <p className="font-[620]">{line ? "Your shape" : "Draw a line here"}</p>
        <div className="-mr-2 flex text-[15px]" role="group" aria-label="Start from a shape">
          {SHAPES.map((s) => (
            <button key={s.name} type="button" onClick={() => setLine(Array.from({ length: STEPS }, (_, i) => clamp(s.at(i / (STEPS - 1)))))} className="min-h-10 rounded px-2.5 font-[560] text-[var(--ink-2)] hover:bg-[var(--shade)] hover:text-[var(--ink)]">
              {s.name}
            </button>
          ))}
          {line && (
            <button type="button" onClick={() => setLine(null)} className="min-h-10 rounded px-2.5 font-[560] text-[var(--cobalt)] hover:bg-[var(--shade)]">
              Reset
            </button>
          )}
        </div>
      </div>

      <div
        ref={pad}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="relative h-[240px] cursor-crosshair touch-none select-none border-y border-[var(--line)] sm:h-[300px]"
        role="img"
        aria-label={line ? "The shape you drew" : "The gestures and notes from one real run of the model"}
      >
        {[0, 1, 2, 3].map((bar) => (
          <div key={bar} className="absolute inset-y-0 border-r border-[var(--line)] last-of-type:border-r-0" style={{ left: `${bar * 25}%`, width: "25%", background: bar % 2 ? undefined : "color-mix(in srgb, var(--shade) 45%, transparent)" }} />
        ))}
        {!line && sample.notes.map((n) => <SampleNote key={n.start} n={n} y={n.y} />)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <polyline points={path} fill="none" stroke="var(--orange)" strokeWidth={line ? 5 : 3} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <Tokens tokens={tokens} />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[var(--line)] px-4 py-4 sm:px-5">
        <button type="button" onClick={generate} className="btn btn-melody">
          {line ? "Write my melody" : "Generate from this shape"}
        </button>
        <p className="min-w-[200px] flex-1 text-[15px] leading-snug text-[var(--ink-2)]">
          {line
            ? "Sends these 64 gestures to the model. If its GPU is asleep, the first melody takes a few minutes."
            : "One real run: the orange line is the shape that went in, the blue notes are what the model wrote. All 52 note changes move the way it asked."}
        </p>
      </div>
    </div>
  );
}

function SampleNote({ n, y }: { n: StepNote; y: number }) {
  return (
    <div
      className="absolute h-3 -translate-y-1/2 rounded-[3px] bg-[var(--cobalt)]"
      style={{ left: `calc(${(n.start / STEPS) * 100}% + 1px)`, width: `calc(${(n.length / STEPS) * 100}% - 2px)`, top: `${y * 100}%` }}
    />
  );
}

/** One mark per sixteenth note: up or down in three sizes, a dot for a repeat, a dash for a hold. */
function Tokens({ tokens }: { tokens: number[] }) {
  return (
    <div className="relative h-14" role="img" aria-label="The same shape as 64 gesture tokens">
      {tokens.map((g, i) => {
        const size = g >= 5 ? g - 4 : g >= 2 ? g - 1 : 0;
        const h = size * 7;
        return (
          <span
            key={i}
            className="absolute rounded-[2px]"
            style={{
              left: `calc(${(i / STEPS) * 100}% + 1px)`,
              width: `calc(${100 / STEPS}% - 2px)`,
              height: size ? h : g === 1 ? 6 : 2,
              top: size ? (g >= 5 ? 29 : 27 - h) : g === 1 ? 25 : 27,
              background: size ? (g >= 5 ? "var(--orange)" : "var(--cobalt)") : g === 1 ? "var(--ink-3)" : "var(--line)",
            }}
          />
        );
      })}
    </div>
  );
}
