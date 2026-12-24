/** Links and facts shared across the site. */
export const SITE = {
  name: "Duncan Larzelere",
  author: "Duncan Larzelere",
  email: "duncan.larzelere@gmail.com",
  resume: "/resume.pdf",
  /** what I am looking for, shown on the home and About pages */
  looking: "Available part-time (remote) this winter and full-time for summer 2027.",
  github: "https://github.com/slamduncaan747",
  linkedin: "https://www.linkedin.com/in/duncan-larzelere",
  x: "https://x.com/duncanlarz",
};

export const MELODY = {
  code: "https://github.com/slamduncaan747/Melody-Diffuser",
  weights: "https://huggingface.co/DuncanLarz/Melody-Diffuser",
  paper: "/paper.pdf",
};

/*
 * Demos that are deployed from their own repos and embedded here. Each address
 * can be pointed at a local copy with the variable beside it (see env.example).
 */
export const OTTO = {
  app: process.env.NEXT_PUBLIC_OTTO_URL ?? "https://slamduncaan747.github.io/Poker-rl/",
  code: "https://github.com/slamduncaan747/Poker-rl",
};

export const PING_PONG = {
  app: process.env.NEXT_PUBLIC_PING_PONG_URL ?? "https://slamduncaan747.github.io/pingpong-by-eye/",
  code: "https://github.com/slamduncaan747/pingpong-by-eye",
};

export const SKIDDLE = {
  app: process.env.NEXT_PUBLIC_SKIDDLE_URL ?? "https://skidle.vercel.app/",
  code: "https://github.com/slamduncaan747/Skidle",
};

/** Orbit is served from this site: scripts/sync-orbit.mjs copies it into public/. */
export const ORBIT = {
  app: "/orbit-app/index.html",
};

/** So is BaristaBench: scripts/sync-barista.mjs. Its repo is private, so there is no code link. */
export const BARISTA = {
  app: "/barista-app/index.html",
};
