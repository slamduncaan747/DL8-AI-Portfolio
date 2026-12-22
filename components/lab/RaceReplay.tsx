"use client";

import { useEffect, useRef, useState } from "react";
import { fitCanvas } from "@/lib/canvas";

interface Race {
  course: string;
  length: number;
  /** positions per second */
  hz: number;
  /** the ground the hill picture covers, in metres */
  hill: { x0: number; x1: number; d0: number; d1: number };
  trees: number[][];
  rocks: number[][];
  jumps: number[][];
  /** when the AI hits a tree, in seconds */
  hits: number[];
  racers: Array<{ name: string; time: number; path: number[] }>;
}
interface Skier {
  name: string;
  time: number;
  x: Float32Array;
  d: Float32Array;
}

const END = 51;
const AI = "#ff5425";
const NAVY = "#16406b";
const PINE = ["#17403f", "#22585a", "#3b7f78", "#e8f3f7"];
const LARCH = ["#a8651a", "#c98526", "#e3a83f", "#fff1cf"];
/** width of a tree picture in tree radii: the tree itself, then its shadow to the lower right */
const TREE_SIZE = 3;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const nth = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;

/** Value of a smooth curve through the recorded points, at point number f; with `slope`, how fast it changes there. */
function curve(a: Float32Array, f: number, slope = false) {
  const n = a.length;
  const i = Math.floor(f);
  const u = f - i;
  const p0 = a[i > 0 ? i - 1 : 0];
  const p1 = a[i];
  const p2 = a[i + 1 < n ? i + 1 : n - 1];
  const p3 = a[i + 2 < n ? i + 2 : n - 1];
  const c1 = (p2 - p0) / 2;
  const c2 = p0 - 2.5 * p1 + 2 * p2 - p3 / 2;
  const c3 = (p3 - p0) / 2 + 1.5 * (p1 - p2);
  return slope ? c1 + u * (2 * c2 + 3 * u * c3) : p1 + u * (c1 + u * (c2 + u * c3));
}

/** radius of the tree in its picture, in pixels: about as large as a big one gets on a sharp screen */
const TREE_PX = 56;
/** the same tree turned a few ways, so a wood doesn't look stamped */
const TURNS = 4;

/** Pictures of a tree from above: tiers of branches, turned a little against each other, and a shadow. */
function drawTrees(colors: string[]) {
  return Array.from({ length: TURNS }, (_, turn) => {
    const c = document.createElement("canvas");
    c.width = c.height = TREE_SIZE * TREE_PX;
    const g = c.getContext("2d")!;
    const s = TREE_PX;
    const tier = (size: number, twist: number, color: string, off = 0) => {
      g.fillStyle = color;
      g.beginPath();
      for (let k = 0; k < 18; k++) {
        const a = turn * 1.7 + twist + (k * Math.PI) / 9;
        const q = size * (k % 2 ? 0.66 : 1) * s;
        g.lineTo((1.1 + off) * s + Math.cos(a) * q, (1.1 + off) * s + Math.sin(a) * q);
      }
      g.fill();
    };
    tier(1, 0, "rgba(22,64,107,0.22)", 0.7);
    tier(1, 0, colors[0]);
    tier(0.72, 0.2, colors[1]);
    tier(0.45, 0.4, colors[2]);
    tier(0.2, 0.1, colors[3]);
    return c;
  });
}

/**
 * A race from Skiddle seen from above: its trained AI against twenty scripted
 * skiers. Paths, trees and terrain come from the game itself, by way of
 * scripts/ski-race.mjs.
 */
export function RaceReplay() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const running = useRef(true);
  const wake = useRef<() => void>(() => {});
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const [hud, setHud] = useState<{ t: number; rank: number; order: Array<{ name: string; gap: string }> }>({ t: 0, rank: 1, order: [] });

  useEffect(() => {
    const el = canvas.current!;
    const strip = field.current!;
    const ctx = el.getContext("2d", { alpha: false })!; // it covers its box, so nothing behind it needs drawing
    const sctx = strip.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let race: Race | null = null;
    let skiers: Skier[] = [];
    let hill: HTMLImageElement | null = null;
    let visible = false;
    let raf = 0;
    let last = 0;
    let told = -1;
    let gone = false;
    let w = 1;
    let h = 1;
    let font = "";
    let sw = 1;
    let sh = 1;
    let pines: HTMLCanvasElement[] = [];
    let larches: HTMLCanvasElement[] = [];
    /** where each skier is this frame */
    let now: Array<{ x: number; d: number; vx: number; vd: number }> = [];

    const load = async () => {
      const img = new Image();
      img.src = "/ski-hill.webp";
      const [data] = await Promise.all([fetch("/ski-race.json").then((r) => r.json() as Promise<Race>), img.decode()]);
      if (gone) return;
      race = data;
      hill = img;
      pines = drawTrees(PINE);
      larches = drawTrees(LARCH);
      skiers = data.racers.map((r) => {
        const n = r.path.length / 2;
        const x = new Float32Array(n);
        const d = new Float32Array(n);
        let px = 0;
        let pd = 0;
        for (let i = 0; i < n; i++) {
          x[i] = (px += r.path[i * 2]) / 10;
          d[i] = (pd += r.path[i * 2 + 1]) / 10;
        }
        return { name: r.name, time: r.time, x, d };
      });
      if (still) {
        clock.current = 45;
        running.current = false;
        setPlaying(false);
      }
      now = skiers.map(() => ({ x: 0, d: 0, vx: 0, vd: 1 }));
      setReady(true);
      wake.current();
    };

    const draw = () => {
      if (!race || !hill) return;
      const { hz, length, hill: box } = race;
      const t = clock.current;
      const at = (k: number, time: number) => clamp(time * hz, 0, skiers[k].x.length - 1.001);
      for (let i = 0; i < skiers.length; i++) {
        const f = at(i, t);
        const p = now[i];
        p.x = curve(skiers[i].x, f);
        p.d = curve(skiers[i].d, f);
        p.vx = curve(skiers[i].x, f, true);
        p.vd = curve(skiers[i].d, f, true) || 1e-6;
      }
      const s = clamp(h / 44, 6.5, 12); // pixels per metre
      const wide = w / s;
      const tall = h / s;

      // The camera follows the AI, which sits right of the middle so its rivals stay in view.
      const left = clamp(now[0].d - wide * 0.64, box.d0, box.d1 - wide);
      let mid = 0;
      for (let k = -4; k <= 4; k++) mid += curve(skiers[0].x, at(0, t + k * 0.3)) / 9;
      const top = clamp(mid - tall / 2, box.x0, box.x1 - tall);
      const X = (d: number) => (d - left) * s;
      const Y = (x: number) => (x - top) * s;

      const px = hill.width / (box.d1 - box.d0);
      ctx.drawImage(hill, (left - box.d0) * px, (top - box.x0) * px, wide * px, tall * px, 0, 0, w, h);

      ctx.lineCap = "round";
      for (const [x, d, half] of race.jumps) {
        if (d < left - 5 || d > left + wide + 5) continue;
        ctx.strokeStyle = "#f59a23";
        ctx.lineWidth = 0.45 * s;
        ctx.beginPath();
        ctx.moveTo(X(d), Y(x - half + 1.8));
        ctx.lineTo(X(d), Y(x + half - 1.8));
        ctx.stroke();
      }
      // the finish, as two rows of squares
      if (length < left + wide + 5)
        for (let k = -9; k < 9; k++)
          for (let r = 0; r < 2; r++) {
            ctx.fillStyle = (k + r) % 2 ? "#121212" : "#ffffff";
            ctx.fillRect(X(length + r), Y(k), s, s);
          }
      ctx.fillStyle = "#73808f";
      for (const [x, d, r] of race.rocks) {
        ctx.beginPath();
        ctx.arc(X(d), Y(x), r * s, 0, 7);
        ctx.fill();
      }

      // tracks in the snow
      const trail = (i: number, color: string, width: number, seconds: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let q = Math.max(0, t - seconds); q < t; q += 0.1) {
          const f = at(i, q);
          ctx.lineTo(X(curve(skiers[i].d, f)), Y(curve(skiers[i].x, f)));
        }
        ctx.lineTo(X(now[i].d), Y(now[i].x));
        ctx.stroke();
      };
      for (let i = skiers.length - 1; i > 0; i--) if (now[i].d > left - 90) trail(i, "rgba(22,64,107,0.26)", 0.22 * s, 3);
      trail(0, "rgba(255,84,37,0.75)", 0.34 * s, 5);

      const skier = (i: number, color: string) => {
        const p = now[i];
        ctx.save();
        ctx.translate(X(p.d), Y(p.x));
        ctx.rotate(Math.atan2(p.vx, p.vd));
        ctx.fillStyle = "rgba(22,64,107,0.28)";
        ctx.fillRect(-1.1 * s, 0.35 * s, 2.3 * s, 0.75 * s);
        ctx.fillStyle = "#121212";
        ctx.fillRect(-1.2 * s, -0.42 * s, 2.7 * s, 0.2 * s);
        ctx.fillRect(-1.2 * s, 0.22 * s, 2.7 * s, 0.2 * s);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(-0.75 * s, -0.6 * s, 1.35 * s, 1.2 * s, 0.42 * s);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0.12 * s, 0, 0.32 * s, 0, 7);
        ctx.fill();
        ctx.restore();
      };
      for (let i = skiers.length - 1; i > 0; i--) if (now[i].d > left - 3) skier(i, NAVY);
      skier(0, AI);

      for (const [x, d, tallness, larch] of race.trees) {
        const r = tallness * 0.17;
        if (d < left - r - 2 || d > left + wide + r || x < top - r || x > top + tall + r) continue;
        const size = TREE_SIZE * r * s;
        ctx.drawImage((larch ? larches : pines)[Math.abs(d) % TURNS], X(d) - 1.1 * r * s, Y(x) - 1.1 * r * s, size, size);
      }

      const order = now.map((p, i) => ({ i, d: p.d, over: t >= skiers[i].time ? skiers[i].time : null }));
      order.sort((a, b) => (a.over ?? 1e3) - (b.over ?? 1e3) || b.d - a.d);
      const rank = order.findIndex((o) => o.i === 0) + 1;

      // name the AI and whoever is nearest to it
      const rival = order[rank === 1 ? 1 : rank - 2].i;
      ctx.font = font;
      ctx.textBaseline = "middle";
      const tag = (i: number, color: string, up: boolean) => {
        const text = i ? skiers[i].name : race!.hits.some((at) => t >= at && t < at + 1.6) ? "AI hits a tree" : "AI";
        const tw = ctx.measureText(text).width + 14;
        const tx = clamp(X(now[i].d) - tw / 2, 6, w - tw - 6);
        const ty = Y(now[i].x) + (up ? -2.1 * s - 24 : 2.1 * s);
        ctx.fillStyle = color;
        ctx.fillRect(tx, ty, tw, 24);
        ctx.fillStyle = i ? "#fff" : "#121212";
        ctx.fillText(text, tx + 7, ty + 13);
      };
      const above = now[0].x <= now[rival].x;
      if (now[rival].d > left) tag(rival, NAVY, !above);
      tag(0, AI, above);

      // the whole field along the course
      sctx.clearRect(0, 0, sw, sh);
      sctx.fillStyle = "rgba(22,64,107,0.28)";
      sctx.fillRect(0, sh / 2 - 1, sw, 2);
      const mark = (i: number, color: string, mw: number, mh: number) => {
        sctx.fillStyle = color;
        sctx.fillRect(clamp((now[i].d / length) * sw - mw / 2, 0, sw - mw), (sh - mh) / 2, mw, mh);
      };
      for (let i = skiers.length - 1; i > 0; i--) mark(i, NAVY, 3, 14);
      mark(0, AI, 7, sh);

      const tick = Math.floor(t * 6);
      if (tick !== told) {
        told = tick;
        const first = order[0];
        const gap = (o: (typeof order)[number]) => {
          if (o === first) return o.over ? `${o.over.toFixed(2)} s` : "leads";
          return o.over && first.over ? `+${(o.over - first.over).toFixed(2)} s` : `${(first.d - o.d).toFixed(1)} m`;
        };
        setHud({ t, rank, order: order.slice(0, 4).map((o) => ({ name: o.i ? skiers[o.i].name : "AI", gap: gap(o) })) });
      }
    };

    const frame = (at: number) => {
      raf = 0;
      const dt = Math.min(0.1, (at - last) / 1000 || 0);
      last = at;
      if (running.current) {
        clock.current += dt;
        if (clock.current > END) clock.current = 0;
      }
      draw();
      if (visible && running.current) raf = requestAnimationFrame(frame);
    };
    wake.current = () => {
      told = -1;
      if (!raf && race) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const size = new ResizeObserver(() => {
      ({ w, h } = fitCanvas(el, ctx, 1.6e6));
      ({ w: sw, h: sh } = fitCanvas(strip, sctx));
      ctx.fillStyle = "#cfdff0"; // until the hill has loaded
      ctx.fillRect(0, 0, w, h);
      font = `640 ${w < 600 ? 14 : 16}px ${getComputedStyle(el).fontFamily}`;
      draw();
    });
    size.observe(el);
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        load().catch(() => {});
      },
      { rootMargin: "700px" },
    );
    near.observe(el);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake.current();
    });
    seen.observe(el);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      size.disconnect();
      near.disconnect();
      seen.disconnect();
    };
  }, []);

  const toggle = () => {
    running.current = !running.current;
    setPlaying(running.current);
    wake.current();
  };
  const scrub = (t: number) => {
    clock.current = t;
    setHud((h) => ({ ...h, t })); // at once, or the slider jumps back until the next frame
    wake.current();
  };

  return (
    <div className="mt-10">
      <canvas ref={canvas} className="block h-[clamp(300px,33vw,540px)] w-full bg-[#cfdff0]" role="img" aria-label="The race from above: the AI, in orange, hits three trees on the way down a winding forest course and still finishes ahead of twenty skiers" />
      <div className="container mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <canvas ref={field} className="block h-6 w-full" aria-hidden="true" />
          <div className="mt-2 flex items-center gap-5">
            <button type="button" onClick={toggle} disabled={!ready} aria-label={playing ? "Pause the race" : "Play the race"} className="flex h-14 w-14 shrink-0 items-center justify-center bg-[var(--ink)] text-white">
              <svg width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                {playing ? <path d="M3 2h4v14H3zM11 2h4v14h-4z" /> : <path d="M4 1.5v15L16.5 9z" />}
              </svg>
            </button>
            <input
              type="range"
              min={0}
              max={END}
              step={0.1}
              value={hud.t}
              onChange={(e) => scrub(Number(e.target.value))}
              aria-label="Time in the race"
              aria-valuetext={`${hud.t.toFixed(0)} seconds, AI ${nth(hud.rank)}`}
              className="slider min-w-0 flex-1"
              style={{ "--thumb": AI } as React.CSSProperties}
            />
            <span className="w-[3.6em] shrink-0 text-right text-[18px] font-[600] tabular-nums">{Math.min(hud.t, END).toFixed(1)} s</span>
          </div>
          <p className="mt-6 max-w-[62ch]">
            This race happened: these are the paths the game recorded. The AI learned by reinforcement learning on the game&rsquo;s own physics. It steers, tucks and brakes like a player, choosing 20 times a second, and it is never told which track it is on. It sees trees only as a coarse grid of rough snow ahead, which is why it clips a few. The skiers in blue follow scripts, and on two of the game&rsquo;s nine tracks the best of them still beats it.
          </p>
        </div>
        <div className="flex items-start gap-8">
          <p className="w-[3.1em] shrink-0 font-display text-[clamp(3.5rem,6vw,5.5rem)] font-[760] leading-[0.85] tracking-[-0.04em]">
            {nth(hud.rank)}
            <span className="mt-3 block font-sans text-[16px] font-[500] leading-snug tracking-normal">the AI, of 21</span>
          </p>
          <ol className="min-w-0 flex-1 text-[17px]" aria-label="Leaders">
            {(hud.order.length ? hud.order : Array.from({ length: 4 }, () => ({ name: "", gap: "" }))).map((o, i) => (
              <li key={i} className={`flex min-h-10 items-center justify-between gap-4 border-b border-[#16406b]/25 px-2 ${o.name === "AI" ? "bg-[#ff5425] font-[680]" : ""}`}>
                <span className="truncate">{o.name}</span>
                <span className="shrink-0 tabular-nums">{o.gap}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
