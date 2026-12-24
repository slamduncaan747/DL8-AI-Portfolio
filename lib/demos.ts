import { BARISTA, MELODY, ORBIT, OTTO, PING_PONG, SKIDDLE } from "./site";

export interface Demo {
  /** the demo's address: /slug */
  slug: string;
  name: string;
  /** the name as two short lines or one, for the wall */
  stack: string[];
  /** one line: what it does, for someone who has never heard of it */
  line: string;
  /** what the button on the wall says */
  action: string;
  /** what it is built with */
  tech: string;
  /** square, muted, looping footage: public/loops/<loop>.av1.mp4, .mp4 and a .webp still */
  loop: string;
  /** the color of the demo's world: its strip on the wall, its bar and its loading screen */
  color: string;
  /** text on that color */
  ink: "white" | "black";
  /** the top of the footage fades into this, so the name can be read; defaults to `color` */
  top?: string;
  /** the name's color on the footage, when it differs from `ink` */
  nameInk?: "white" | "black";
  /** the point of the footage (0 to 1, from the left) to keep in view when the strip is narrow */
  focus: number;
  /** the same from the top, for screens that crop the footage's height */
  focusY?: number;
  /** the demo's own pages; the first is the demo itself */
  tabs: Array<{ id: string; label: string; href: string }>;
  links: Array<{ label: string; href: string }>;
}

/** the address of a file in public/loops; FOOTAGE is set in next.config.ts and changes when any clip does */
export const footage = (file: string) => `/loops/${file}?v=${process.env.FOOTAGE}`;

/**
 * The demos, in the order they stand on the wall. The first one starts open.
 * To add one, see "Add a demo" in the README.
 */
export const DEMOS: Demo[] = [
  {
    slug: "ping-pong",
    name: "Ping pong",
    stack: ["Ping", "pong"],
    line: "A simulated robot arm that plays from two camera feeds, trained with reinforcement learning and self-play.",
    action: "Play against it",
    tech: "PyTorch, PPO, CNN, GRU, MuJoCo",
    loop: "pong",
    color: "#b5231b",
    ink: "white",
    focus: 0.1,
    focusY: 0.6,
    tabs: [{ id: "play", label: "Play", href: "/ping-pong" }],
    links: [
      { label: "How it works", href: `${PING_PONG.app}writeup.html` },
      { label: "Code", href: PING_PONG.code },
    ],
  },
  {
    slug: "barista-bench",
    name: "BaristaBench",
    stack: ["Barista", "Bench"],
    line: "A robotics RL environment and benchmark set in a coffee bar.",
    action: "See the bar",
    tech: "MuJoCo, Python, WebAssembly, three.js",
    loop: "barista",
    color: "#cf8743",
    ink: "black",
    top: "#24130c",
    nameInk: "white",
    focus: 0.6,
    tabs: [
      { id: "bar", label: "The bar", href: "/barista-bench" },
      { id: "write-up", label: "How it works", href: "/barista-bench/write-up" },
    ],
    links: [],
  },
  {
    slug: "melody-diffuser",
    name: "Melody Diffuser",
    stack: ["Melody", "Diffuser"],
    line: "A 32M-parameter diffusion transformer that turns a drawn contour into a melody.",
    action: "Draw a melody",
    tech: "PyTorch, discrete diffusion, transformers",
    loop: "melody",
    color: "#2036cf",
    ink: "white",
    focus: 0.28,
    tabs: [
      { id: "demo", label: "Demo", href: "/melody-diffuser" },
      { id: "write-up", label: "How it works", href: "/melody-diffuser/write-up" },
    ],
    links: [
      { label: "Code", href: MELODY.code },
      { label: "Paper", href: MELODY.paper },
      { label: "Weights", href: MELODY.weights },
    ],
  },
  {
    slug: "otto",
    name: "Otto",
    stack: ["Otto"],
    line: "A heads-up poker AI that models its opponent and adjusts its strategy.",
    action: "Play a hand",
    tech: "TypeScript, Monte Carlo CFR, PPO, Bayesian inference",
    loop: "otto",
    color: "#ffcf4a",
    ink: "black",
    focus: 0.42,
    tabs: [
      { id: "play", label: "Play", href: "/otto" },
      { id: "you", label: "Your style", href: "/otto?view=you" },
      { id: "arena", label: "Arena", href: "/otto?view=arena" },
      { id: "how", label: "How it works", href: "/otto?view=how" },
    ],
    links: [{ label: "Code", href: OTTO.code }],
  },
  {
    slug: "orbit",
    name: "Orbit",
    stack: ["Orbit"],
    line: "A music studio you control by typing, speaking, singing or whistling.",
    action: "Make a song",
    tech: "JavaScript, Web Audio, Claude, GPT and Gemini APIs",
    loop: "orbit",
    color: "#0a0b0d",
    ink: "white",
    focus: 0.5,
    tabs: [
      { id: "studio", label: "Studio", href: "/orbit" },
      { id: "write-up", label: "How it works", href: "/orbit/write-up" },
    ],
    links: [],
  },
  {
    slug: "skiddle",
    name: "Skiddle",
    stack: ["Skiddle"],
    line: "A daily ski race against a rival trained on the game’s own physics.",
    action: "Start a race",
    tech: "PyTorch, PPO, JavaScript, WebGL",
    loop: "ski",
    color: "#e4effa",
    ink: "black",
    top: "#1d5fa8",
    nameInk: "white",
    focus: 0.52,
    focusY: 0.8,
    tabs: [
      { id: "race", label: "Race", href: "/skiddle" },
      { id: "watch", label: "Watch the AI", href: "/skiddle/watch" },
      { id: "write-up", label: "How it works", href: "/skiddle/write-up" },
    ],
    links: [{ label: "Code", href: SKIDDLE.code }],
  },
];

export const demo = (slug: string) => DEMOS.find((d) => d.slug === slug)!;

/** The one after this on the wall, so every demo leads to another. */
export const nextDemo = (slug: string) => DEMOS[(DEMOS.findIndex((d) => d.slug === slug) + 1) % DEMOS.length];

export const EMBED = {
  pingPong: PING_PONG.app,
  skiddle: SKIDDLE.app,
  /** the game's spectator page: the trained policy against twelve scripted skiers, with its inputs and choices on show */
  skiddleWatch: `${SKIDDLE.app}arena.html?course=larch-woods&bots=12&policy=rl/policies/allround.json&brain=1&focus=rl&cam=chase&loop=1`,
  orbit: ORBIT.app,
  baristaBench: BARISTA.app,
};

/** The server a demo loads from, if it isn't this one. */
export function demoOrigin(slug: string) {
  const app = { "ping-pong": PING_PONG.app, skiddle: SKIDDLE.app, otto: OTTO.app }[slug];
  return app && new URL(app).origin;
}
