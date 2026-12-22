"use client";

import { useEffect, useRef, useState } from "react";
import data from "@/lib/data/otto-river.json";

const LABELS: Record<string, { name: string; note: (weak: number, middle: number) => string }> = {
  station: {
    name: "Calls everything",
    note: (weak) => `Bluffing someone who never folds burns money, so Otto stops. It bets the weakest quarter of its hands ${weak}% of the time instead of ${WEAK}%.`,
  },
  scared: {
    name: "Folds under pressure",
    note: (weak, middle) => `This player gives up when pushed, so Otto pushes with more. It bets its middling hands ${middle}% of the time instead of ${MIDDLE}%.`,
  },
  nit: {
    name: "Waits for great hands",
    note: (weak) => `This player folds until the cards are perfect. Otto bluffs the weakest quarter of its hands ${weak}% of the time, up from ${WEAK}%.`,
  },
  maniac: {
    name: "Bets everything",
    note: (weak, middle) => `Against someone who plays almost any two cards, Otto bets its middling hands ${middle}% of the time instead of ${MIDDLE}%, and cuts back on bluffs.`,
  },
};
const ORDER = ["station", "scared", "nit", "maniac"];

const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100);
/** weakest 8 of the 32 strength buckets, and the 12 above them */
const weak = (xs: number[]) => avg(xs.slice(0, 8));
const middle = (xs: number[]) => avg(xs.slice(8, 20));
const WEAK = weak(data.equilibrium);
const MIDDLE = middle(data.equilibrium);
const N = data.equilibrium.length;
const MAX_WIN = 400;

/** the equilibrium strategy as a stepped line over the columns */
const EQ_PATH = data.equilibrium.map((v, i) => `${i ? "L" : "M"}${(i / N) * 100},${(1 - v) * 100} L${((i + 1) / N) * 100},${(1 - v) * 100}`).join(" ");

/**
 * How often Otto bets one river spot with each strength of hand, against four
 * kinds of player. Read from Otto's trained weights by scripts/otto-river.ts.
 */
export function OttoRiver() {
  const [id, setId] = useState(ORDER[0]);
  const [learned, setLearned] = useState(false);
  const [over, setOver] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const player = data.players.find((p) => p.id === id)!;
  const bets = learned ? player.bets : data.equilibrium;

  // start from the balanced strategy and let it shift once the chart is on screen
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setLearned(true);
        seen.disconnect();
      },
      { threshold: 0.55 },
    );
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, []);

  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div ref={root}>
      <p id="otto-opponent" className="mb-3 font-[560]">
        Pick who Otto is up against
      </p>
      <div role="radiogroup" aria-labelledby="otto-opponent" className="choices">
        {ORDER.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={id === k}
            onClick={() => {
              setLearned(true);
              setId(k);
            }}
          >
            {LABELS[k].name}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_330px]">
        <figure>
          <figcaption className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <span className="font-[620]">How often Otto bets after the last card, by strength of its hand</span>
            <span className="flex gap-5 text-[15.5px]">
              <span className="flex items-center gap-2">
                <i className="h-3 w-3 bg-[#121212]" /> Against this player
              </span>
              <span className="flex items-center gap-2">
                <i className="h-0.5 w-5 bg-[#c2301f]" /> Balanced play
              </span>
            </span>
          </figcaption>

          <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
            <div className="flex flex-col justify-between text-right text-[14.5px] leading-none tabular-nums" aria-hidden="true">
              <span>100%</span>
              <span>50%</span>
              <span>0%</span>
            </div>
            <div className="relative h-[240px] sm:h-[320px]" onPointerLeave={() => setOver(null)} aria-hidden="true">
              {[0, 50, 100].map((y) => (
                <div key={y} className="absolute inset-x-0 h-px bg-black/20" style={{ top: `${y}%` }} />
              ))}
              <div className="absolute inset-0 flex">
                {bets.map((v, i) => (
                  <div key={i} className="flex h-full flex-1 items-end px-px" onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)}>
                    <div
                      className="h-full w-full origin-bottom transition-[transform,background-color] duration-500 ease-out motion-reduce:transition-none"
                      style={{ transform: `scaleY(${Math.max(0.006, v)})`, transitionDelay: `${i * 9}ms`, background: over === i ? "#5a4a1c" : "#121212" }}
                    />
                  </div>
                ))}
              </div>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                <path d={EQ_PATH} fill="none" stroke="#ffcf4a" strokeWidth={6} vectorEffect="non-scaling-stroke" />
                <path d={EQ_PATH} fill="none" stroke="#c2301f" strokeWidth={3} vectorEffect="non-scaling-stroke" />
              </svg>
              {over !== null && (
                <div
                  className="pointer-events-none absolute top-2 z-10 w-[190px] bg-white px-3 py-2.5 text-[14.5px] leading-snug"
                  style={{ left: `${((over + 0.5) / N) * 100}%`, transform: `translateX(${over < N / 3 ? "12px" : over > (2 * N) / 3 ? "calc(-100% - 12px)" : "-50%"})` }}
                >
                  <div className="text-[var(--ink-2)]">Beats {Math.round((over / N) * 100)}–{Math.round(((over + 1) / N) * 100)}% of hands</div>
                  <div>
                    <b className="tabular-nums">{pct(player.bets[over])}</b> against this player
                  </div>
                  <div>
                    <b className="tabular-nums">{pct(data.equilibrium[over])}</b> balanced play
                  </div>
                </div>
              )}
            </div>
            <div />
            <div className="mt-2.5 flex justify-between text-[15px]" aria-hidden="true">
              <span>Worst hand</span>
              <span>Best hand</span>
            </div>
          </div>
          <div className="sr-only">
            <table>
              <caption>Chance of betting the river by hand strength, {LABELS[id].name.toLowerCase()}</caption>
              <thead>
                <tr>
                  <th>Hands beaten</th>
                  <th>Otto</th>
                  <th>Balanced play</th>
                </tr>
              </thead>
              <tbody>
                {player.bets.map((v, i) => (
                  <tr key={i}>
                    <th>{Math.round((i / N) * 100)}%</th>
                    <td>{pct(v)}</td>
                    <td>{pct(data.equilibrium[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>

        <div className="flex flex-col gap-8" aria-live="polite">
          <p className="text-[19px] leading-[1.45] lg:min-h-[8.7em]">{LABELS[id].note(weak(player.bets), middle(player.bets))}</p>
          <div>
            <p className="font-[620]">Won per 100 hands</p>
            <p className="text-[15.5px]">In big blinds, over {data.evalHands.toLocaleString("en-US")} hands</p>
            <ul className="mt-4 grid gap-4">
              <Win label="Otto" value={player.ottoWin} ci={player.ottoCI} color="#121212" />
              <Win label="Balanced play" value={player.equilibriumWin} ci={player.equilibriumCI} color="#c2301f" />
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Win({ label, value, ci, color }: { label: string; value: number; ci: number; color: string }) {
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <span>{label}</span>
        <span className="tabular-nums">
          <b className="text-[19px] font-[660]">+{Math.round(value)}</b> <span className="text-[15.5px]">± {Math.round(ci)}</span>
        </span>
      </div>
      <div className="mt-1.5 h-4 bg-black/10" aria-hidden="true">
        <div className="h-full origin-left transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${value / MAX_WIN})`, background: color }} />
      </div>
    </li>
  );
}
