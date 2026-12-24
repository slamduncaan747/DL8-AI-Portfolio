# DL8 AI

The site at **[dl8ai.com](https://dl8ai.com)**: the portfolio of Duncan Larzelere. Every project on it runs in the browser.

| Demo | What it is | Where it runs | Code |
|---|---|---|---|
| **Ping pong** | A simulated robot arm that plays by eye, from two cameras | GitHub Pages, embedded | [pingpong-by-eye](https://github.com/slamduncaan747/pingpong-by-eye) |
| **Skiddle** | A downhill racer with an AI trained by reinforcement learning | Vercel (`skidle`), embedded | [Skidle](https://github.com/slamduncaan747/Skidle) |
| **Orbit** | A music studio you talk to | Copied into this site | its own repo |
| **Otto** | A poker AI that adapts to how you play | GitHub Pages, embedded | [Poker-rl](https://github.com/slamduncaan747/Poker-rl) |
| **BaristaBench** | A robotics benchmark and RL environment: a robot runs a coffee bar | Copied into this site | `coffee-bench` (private) |
| **Melody Diffuser** | A diffusion model that writes melodies from a drawn shape | Part of this site | [Melody-Diffuser](https://github.com/slamduncaan747/Melody-Diffuser) |

This repo is only the website. Each project's own code lives in its repo.

## Pages

| Route | |
|---|---|
| `/` | The wall of demos, a short introduction, then a section on each project with something to try |
| `/ping-pong` `/barista-bench` `/skiddle` `/orbit` `/otto` `/melody-diffuser` | The demos, each under a bar in its own color |
| `/skiddle/watch` | Skiddle's spectator page: the AI against twelve scripted skiers |
| `/barista-bench/write-up` `/skiddle/write-up` `/orbit/write-up` `/melody-diffuser/write-up` | How they work |
| `/about` | Everything about me: background, other work, résumé, contact |
| `/api/generate` | Calls the Melody Diffuser model on Replicate |
| `/api/orbit/*` | Orbit's server side. It only ever uses a visitor's own API key |

`/research` and `/contact` from the old site redirect to their new homes.

## Add a demo

Add an entry to `DEMOS` in `lib/demos.ts` and a page at `app/<slug>/page.tsx`. The entry puts it on the wall, in the footer and in every demo's "next" link.

```ts
{
  slug: "my-demo",
  name: "My Demo",
  stack: ["My", "Demo"],      // how the name breaks on the wall
  line: "One sentence that says what it does.",
  action: "Try it",
  tech: "PyTorch, TypeScript",
  loop: "my-demo",            // public/loops/my-demo.av1.mp4, .mp4 and .webp
  color: "#0a7a55",           // its strip, bar and loading screen
  ink: "white",               // text on that color
  focus: 0.5,                 // which part of the footage a narrow strip shows, 0 (left) to 1
  tabs: [{ id: "demo", label: "Demo", href: "/my-demo" }],
  links: [{ label: "Code", href: "https://github.com/..." }],
}
```

For an app that is deployed somewhere else, the page is one line:

```tsx
<EmbedPage slug="my-demo" tab="demo" src="https://..." title="What it is" />
```

The footage is a square, silent clip of 7 to 17 seconds that loops cleanly. Only the open strip plays; the others show their first frame, so start the clip on a good one. From a screen recording:

```bash
ffmpeg -i take.mov -an -vf "crop=ih:ih,scale=1800:1800,fps=30" -pix_fmt yuv420p -c:v libsvtav1 -preset 5 -crf 38 -movflags +faststart public/loops/my-demo.av1.mp4
ffmpeg -i take.mov -an -vf "crop=ih:ih,scale=1080:1080,fps=30" -pix_fmt yuv420p -c:v libx264 -crf 25 -movflags +faststart public/loops/my-demo.mp4
ffmpeg -i public/loops/my-demo.av1.mp4 -frames:v 1 -quality 82 public/loops/my-demo.webp
```

The wall is laid out for four to six strips. Awards, work history and smaller projects are in `lib/about.ts`; keep them in step with `public/resume.pdf`.

## Where the live pieces get their data

Everything on the home page is a real result, not a mock-up.

| Piece | Data | To refresh it |
|---|---|---|
| The arm in the dark | `lib/data/ping-pong-sight.json` and `public/see/`, from the ping-pong repo's `site/public/data/performance.json` and `media/see/` | Copy them again |
| The ski race | `public/ski-race.json` and `public/ski-hill.webp`, simulated with the game's own code | `node scripts/ski-race.mjs ../Skidle` |
| Otto's betting | `lib/data/otto-river.json`, read from Otto's trained weights | See the top of `scripts/otto-river.ts` |
| The latte, step by step | `lib/data/barista-steps.json` and `public/loops/barista-steps.*`, recorded in the BaristaBench simulator | `node scripts/sync-barista.mjs ../coffee-bench`; for the film, see `scripts/barista-film` |
| The piano roll | One run of Melody Diffuser (`lib/melody-sample.ts`) under the model's own noise schedule (`lib/diffusion.ts`) | |

Orbit is copied in from its own repo by `node scripts/sync-orbit.mjs ../orbit`. Don't edit `public/orbit-app/` or `lib/orbit/worker.mjs` by hand; the next sync replaces them.

BaristaBench is copied in the same way by `node scripts/sync-barista.mjs ../coffee-bench`. Only its `site/` folder comes along; the graders, red team and layout generator stay private.

Otto runs in its paper theme with its navigation hidden (`?embed&theme=paper&nav=0`). The bar's tabs switch its views over `postMessage`, and it reports view changes back.

## Develop

```bash
npm install
cp env.example .env.local   # REPLICATE_API_TOKEN for Melody Diffuser; addresses of local demos, if you want them
npm run dev                 # http://localhost:3000
```

## Deploy (Vercel)

1. Import this repo as a Vercel project (framework: Next.js, no build settings to change).
2. Add the environment variable `REPLICATE_API_TOKEN` (the same token the current dl8ai.com project uses).
3. Move the `dl8ai.com` and `www.dl8ai.com` domains from the old `dl-8-ai` project to this one.

## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · MediaPipe Hands · Tone.js · Replicate
