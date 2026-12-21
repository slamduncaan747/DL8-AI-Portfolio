import { MELODY, OTTO } from "./site";

export interface Project {
  slug: string;
  name: string;
  /** what sort of thing it is, in two or three words */
  kind: string;
  /** one line: what it does, for someone who has never heard of it */
  tagline: string;
  /** two or three sentences for the home page */
  summary: string;
  /** color used for the project's tab underline and write-up */
  accent: string;
  /** the band the project sits on: light paper, or dark ink */
  theme: "paper" | "ink";
  /** "split" puts the text beside the visual; "wide" gives the visual the full width */
  layout: "split" | "wide";
  /** three numbers that show the scale or the result */
  facts: Array<{ value: string; label: string }>;
  stack: string[];
  /** the project's pages; the first is where the main button goes */
  tabs: Array<{ id: string; label: string; href: string }>;
  /** what the main button says */
  action: string;
  links: Array<{ label: string; href: string }>;
  /**
   * A picture or a muted looping video from /public. Leave it out only if the
   * project has its own component in components/home/visuals.tsx.
   */
  media?: { type: "image" | "video"; src: string; alt: string; width: number; height: number; poster?: string; caption?: string };
}

/**
 * The featured projects, in the order they appear. An entry here is all a new
 * project needs: it gets a section on the home page, a link in the footer and
 * the shared bar on its own pages.
 */
export const PROJECTS: Project[] = [
  {
    slug: "melody-diffuser",
    name: "Melody Diffuser",
    kind: "Generative model",
    tagline: "Draw the shape of a tune. A diffusion model writes the notes.",
    summary:
      "Text-to-music models give you a style but little say over the melody. This one takes the shape as its input: a line you draw, or a finger moving in front of a webcam. No dataset pairs melodies with movement, so I derived the gesture labels from the music itself.",
    accent: "var(--cobalt)",
    theme: "paper",
    layout: "split",
    facts: [
      { value: "32M", label: "parameter transformer, trained from scratch" },
      { value: "10M+", label: "four-bar melodies in the training set" },
      { value: "64", label: "denoising steps from noise to music" },
    ],
    stack: ["PyTorch", "Discrete diffusion", "Classifier-free guidance", "MediaPipe", "Replicate", "Next.js"],
    action: "Open the demo",
    tabs: [
      { id: "demo", label: "Demo", href: "/melody-diffuser" },
      { id: "write-up", label: "Write-up", href: "/melody-diffuser/write-up" },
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
    kind: "Game AI",
    tagline: "A poker AI that works out how you play, then plays against that.",
    summary:
      "Otto learned balanced poker by playing itself. At the table it builds a statistical read on your habits, and a policy network trained with reinforcement learning decides how to use it against you. The game engine, the solver and the network, backpropagation included, are written from scratch in TypeScript, and it all plays in your browser.",
    accent: "var(--orange)",
    theme: "ink",
    layout: "wide",
    facts: [
      { value: "66M", label: "iterations of self-play" },
      { value: "39 of 40", label: "unseen opponents it won more from by adapting" },
      { value: "2–7×", label: "the winnings of balanced play against players with a weakness" },
    ],
    stack: ["TypeScript", "Monte Carlo CFR", "Bayesian modelling", "PPO", "Web Workers", "React"],
    action: "Play Otto",
    tabs: [
      { id: "play", label: "Play", href: "/otto" },
      { id: "you", label: "Your style", href: "/otto?view=you" },
      { id: "arena", label: "Arena", href: "/otto?view=arena" },
      { id: "how", label: "Write-up", href: "/otto?view=how" },
    ],
    links: [{ label: "Code", href: OTTO.code }],
  },
];

export const project = (slug: string) => PROJECTS.find((p) => p.slug === slug)!;

export interface SmallProject {
  name: string;
  year: string;
  summary: string;
  stack: string;
  href?: string;
}

/** Shorter entries, listed under the featured projects. */
export const MORE_PROJECTS: SmallProject[] = [
  {
    name: "Prediction-market forecasting engine",
    year: "2026",
    summary: "Live win probabilities for a World Cup draft pool, priced from 54 Kalshi markets and 50,000 simulated brackets per update.",
    stack: "TypeScript, Next.js, Monte Carlo",
  },
  {
    name: "Motorized ping-pong launcher",
    year: "2026",
    summary: "Joystick-aimed, with dual-flywheel firing, servo aiming and a sensor that clears feeder jams.",
    stack: "Python, Raspberry Pi",
  },
  {
    name: "PupPrints",
    year: "2023–25",
    summary: "A pet-portrait service that fine-tunes an image model for each dog and handles upload, payment and delivery. More than 2,000 images processed.",
    stack: "Replicate, image fine-tuning",
  },
  {
    name: "Storefront for composer John Danziger",
    year: "2023–25",
    summary: "Takes card payments, delivers files on purchase and gives the client an admin page for new work.",
    stack: "Next.js, Stripe, Supabase",
    href: "https://johndanziger.com",
  },
  {
    name: "Drifty Car",
    year: "2020–23",
    summary: "A published iOS racing game with custom physics and procedural tracks. More than 17,000 views across 43 countries.",
    stack: "Unity, C#, Firebase",
  },
];
