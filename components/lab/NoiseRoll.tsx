"use client";

import { useEffect, useId, useRef, useState } from "react";
import { corruption, noiseSample, T } from "@/lib/diffusion";
import { HOLD, REST, SAMPLE_MELODY } from "@/lib/melody-sample";
import type { Pluck } from "@/lib/pluck";

const STEPS = SAMPLE_MELODY.length;
/** seconds per sixteenth note, as in the demo (75 BPM) */
const STEP_S = 0.2;
const NOISE = noiseSample(SAMPLE_MELODY, 21);
/** pitches in view: the whole MIDI range under full noise, the melody's own range once it is clean */
const NEAR = { lo: 48, hi: 70 };
const FAR = { lo: -2, hi: 130 };
const INTRO_MS = 3400;
/** below this width two bars are shown at a time, and the view follows playback */
const NARROW = 640;

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** What sits at each position at noise step t: a pitch, or null for silence. */
function readRow(t: number) {
  let held: number | null = null;
  return SAMPLE_MELODY.map((_, i) => {
    const token = NOISE.token(i, t);
    if (token === REST) held = null;
    else if (token !== HOLD) held = token;
    return { pitch: held, noisy: NOISE.noisy(i, t), start: token < HOLD };
  });
}

/**
 * A real Melody Diffuser output on a piano roll, with the model's own noise
 * schedule on a slider. It opens as noise and resolves into the melody when
 * it comes into view; the
 * slider takes it back, and it plays whatever is on screen at the time.
 */
export function NoiseRoll({ className = "", intro = true }: { className?: string; intro?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useRef(intro ? T : 0);
  const introFrom = useRef<number | null>(null);
  const synth = useRef<Pluck | null>(null);
  const startedAt = useRef(0);
  const scheduler = useRef<ReturnType<typeof setInterval> | null>(null);
  const wake = useRef<() => void>(() => {});
  const [step, setStep] = useState(intro ? T : 0);
  const [playing, setPlaying] = useState(false);
  const slider = useId();

  const stop = () => {
    if (scheduler.current) clearInterval(scheduler.current);
    scheduler.current = null;
    synth.current?.stop();
    synth.current = null;
    setPlaying(false);
    wake.current();
  };

  const play = async () => {
    if (synth.current) return stop();
    const { Pluck } = await import("@/lib/pluck");
    const s = new Pluck();
    synth.current = s;
    await s.ctx.resume();
    if (synth.current !== s) return;
    startedAt.current = s.ctx.currentTime + 0.12;
    let next = 0;
    // read each step just before it sounds, so moving the slider changes what you hear
    const pump = () => {
      while (startedAt.current + next * STEP_S < s.ctx.currentTime + 0.12) {
        const row = readRow(t.current);
        const i = next % STEPS;
        if (row[i].start && row[i].pitch !== null) {
          let len = 1;
          while (i + len < STEPS && row[i + len].pitch !== null && !row[i + len].start) len++;
          s.note(row[i].pitch!, startedAt.current + next * STEP_S, len * STEP_S * 0.9);
        }
        next++;
      }
    };
    pump();
    scheduler.current = setInterval(pump, 40);
    setPlaying(true);
    wake.current();
  };

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const first = readRow(t.current);
    // what is on screen, eased towards what the current step says
    const cells = first.map((c) => ({ pitch: c.pitch ?? 60, on: c.pitch === null ? 0 : 1, noise: c.noisy ? 1 : 0 }));
    let zoom = corruption(t.current) / corruption(T);
    let pan = 0;
    let raf = 0;
    let visible = true;
    let last = 0;
    let shown = Math.round(t.current);

    if (intro) {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        t.current = 0;
        zoom = 0;
      }
    }

    const draw = (w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      const lo = mix(NEAR.lo, FAR.lo, zoom);
      const hi = mix(NEAR.hi, FAR.hi, zoom);
      const row = h / (hi - lo);
      const y = (pitch: number) => (hi - pitch) * row;
      const span = w < NARROW ? STEPS / 2 : STEPS;
      const cw = w / span;
      const s = synth.current;
      const at = s && scheduler.current ? Math.max(0, (s.ctx.currentTime - startedAt.current) / STEP_S) % STEPS : null;
      pan = mix(pan, at !== null && at >= span ? STEPS - span : 0, 0.18);
      const x = (step: number) => (step - pan) * cw;

      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let bar = 0; bar < 4; bar += 2) ctx.fillRect(x(bar * 16), 0, cw * 16, h);
      ctx.font = `500 12px ${getComputedStyle(el).fontFamily}`;
      ctx.textBaseline = "bottom";
      for (let c = 0; c <= 128; c += 12) {
        const line = Math.round(y(c - 0.5)) + 0.5;
        if (line < 14 || line > h) continue;
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(0, line, w, 1);
        // label octaves only while there is room between them
        if (row * 12 > 26) {
          ctx.fillStyle = "rgba(255,255,255,0.62)";
          ctx.fillText(`C${c / 12 - 1}`, 8, line - 3);
        }
      }

      const nh = Math.max(3, Math.min(row - 2, 20));
      cells.forEach((c, i) => {
        if (c.on < 0.02) return;
        const lit = at !== null && Math.floor(at) === i;
        const r = Math.round(mix(255, 132, c.noise));
        const g = Math.round(mix(255, 148, c.noise));
        ctx.globalAlpha = c.on;
        ctx.fillStyle = lit ? "#ffcf4a" : `rgb(${r},${g},255)`;
        ctx.beginPath();
        ctx.roundRect(x(i) + 1, y(c.pitch) + (row - nh) / 2 - row / 2, Math.max(2, cw - 2), nh, Math.min(3, nh / 2));
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      if (at !== null) {
        ctx.fillStyle = "#ffcf4a";
        ctx.fillRect(x(at) - 1, 0, 2, h);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (introFrom.current !== null) {
        const k = Math.max(0, Math.min(1, (now - introFrom.current) / INTRO_MS));
        t.current = T * (1 - ease(k));
        if (k === 1) introFrom.current = null;
      }
      const whole = Math.round(t.current);
      if (whole !== shown) setStep((shown = whole));

      const k = 1 - Math.exp(-dt * 11);
      let moving = introFrom.current !== null || synth.current !== null;
      const target = corruption(t.current) / corruption(T);
      zoom = mix(zoom, target, k);
      if (Math.abs(zoom - target) > 0.001 || pan > 0.02) moving = true;
      readRow(t.current).forEach((want, i) => {
        const c = cells[i];
        const pitch = want.pitch ?? c.pitch;
        const on = want.pitch === null ? 0 : 1;
        const noise = want.noisy ? 1 : 0;
        if (Math.abs(c.pitch - pitch) + Math.abs(c.on - on) + Math.abs(c.noise - noise) > 0.01) moving = true;
        c.pitch = mix(c.pitch, pitch, k);
        c.on = mix(c.on, on, k);
        c.noise = mix(c.noise, noise, k);
      });
      draw(el.clientWidth, el.clientHeight);
      if (moving && visible) raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const size = new ResizeObserver(() => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(el.clientWidth, el.clientHeight);
      wake.current();
    });
    size.observe(el);
    // the noise settles into the tune the first time the roll is properly in view
    const start = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        start.disconnect();
        if (t.current !== T) return;
        introFrom.current = performance.now() + 700;
        wake.current();
      },
      { threshold: 0.7 },
    );
    if (intro) start.observe(el);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake.current();
      else if (synth.current) stop(); // don't keep playing once it has scrolled away
    });
    seen.observe(el);

    return () => {
      size.disconnect();
      seen.disconnect();
      start.disconnect();
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      if (scheduler.current) clearInterval(scheduler.current);
      scheduler.current = null;
      synth.current?.stop();
      synth.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the loop reads refs, and runs once per mount
  }, []);

  const drag = (v: number) => {
    introFrom.current = null;
    t.current = v;
    setStep(v);
    wake.current();
  };

  return (
    <div className={className}>
      <div className="relative min-h-[200px] flex-1 lg:max-h-[460px]">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label="Piano roll of a four-bar melody written by Melody Diffuser" />
      </div>
      <div className="border-t border-white/25">
        <div className="container flex flex-wrap items-center gap-x-8 gap-y-3 py-4">
          <button onClick={play} className="flex min-h-12 items-center gap-3 font-[620]" aria-pressed={playing}>
            <span className="flex h-14 w-14 items-center justify-center bg-[var(--yellow)] text-[#121212]">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                {playing ? <rect x="3" y="3" width="12" height="12" /> : <path d="M5 2.2v13.6L16 9z" />}
              </svg>
            </span>
            <span className="w-[8.5em] text-left">{playing ? "Stop" : step > 40 ? "Play the noise" : "Play the melody"}</span>
          </button>
          <div className="flex min-w-[240px] flex-1 items-center gap-4">
            <label htmlFor={slider} className="shrink-0 font-[560]">
              Add noise
            </label>
            <input
              id={slider}
              type="range"
              min={0}
              max={T}
              value={step}
              onChange={(e) => drag(Number(e.target.value))}
              className="slider min-w-0 flex-1"
              style={{ "--thumb": "var(--yellow)" } as React.CSSProperties}
              aria-valuetext={`Step ${step} of ${T}, ${Math.round(corruption(step) * 100)}% of notes randomised`}
            />
            <output htmlFor={slider} className="w-[7.4em] shrink-0 text-right text-[15px] tabular-nums text-white/85">
              {Math.round(corruption(step) * 100)}% random
            </output>
          </div>
        </div>
      </div>
    </div>
  );
}
