import { MELODY, ORBIT, OTTO, PING_PONG, SKIDDLE } from "./site";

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
  /** square, muted, looping footage: public/loops/<loop>.mp4, .webm and a .webp still */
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

/**
 * The demos, in the order they stand on the wall. The first one starts open.
 * To add one, see "Add a demo" in the README.
 */
export const DEMOS: Demo[] = [
  {
    slug: "ping-pong",
    name: "Ping pong",
    stack: ["Ping", "pong"],
    line: "A simulated robot arm that taught itself to play. It finds the ball with two cameras, and you can turn the lights off on it.",
    action: "Play against it",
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
    slug: "skiddle",
    name: "Skiddle",
    stack: ["Skiddle"],
    line: "A ski race with three new tracks every day, and a trained AI that skis them by the same rules you do.",
    action: "Start a race",
    loop: "ski",
    color: "#e4effa",
    ink: "black",
    top: "#1d5fa8",
    nameInk: "white",
    focus: 0.46,
    focusY: 0.85,
    tabs: [
      { id: "race", label: "Race", href: "/skiddle" },
      { id: "watch", label: "Watch the AI", href: "/skiddle/watch" },
      { id: "write-up", label: "How it learned", href: "/skiddle/write-up" },
    ],
    links: [{ label: "Code", href: SKIDDLE.code }],
  },
  {
    slug: "orbit",
    name: "Orbit",
    stack: ["Orbit"],
    line: "A music studio you talk to. Say, type, sing or whistle an idea and it joins the song. Every ring is an instrument and every dot is a note.",
    action: "Make a song",
    loop: "orbit",
    color: "#0d0815",
    ink: "white",
    focus: 0.5,
    tabs: [
      { id: "studio", label: "Studio", href: "/orbit" },
      { id: "write-up", label: "How it works", href: "/orbit/write-up" },
    ],
    links: [],
  },
  {
    slug: "otto",
    name: "Otto",
    stack: ["Otto"],
    line: "A poker AI that works out how you play, then plays against that.",
    action: "Take a seat",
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
    slug: "melody-diffuser",
    name: "Melody Diffuser",
    stack: ["Melody", "Diffuser"],
    line: "Draw the shape of a tune. A diffusion model I trained from scratch writes the notes.",
    action: "Draw a tune",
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
};

/** The server a demo loads from, if it isn't this one. */
export function demoOrigin(slug: string) {
  const app = { "ping-pong": PING_PONG.app, skiddle: SKIDDLE.app, otto: OTTO.app }[slug];
  return app && new URL(app).origin;
}
