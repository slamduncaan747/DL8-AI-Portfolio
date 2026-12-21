# DL8 AI

The portfolio site at **[dl8ai.com](https://dl8ai.com)**: AI projects by Duncan Larzelere.

| Project | What it is | Code |
|---|---|---|
| **Melody Diffuser** | A gesture-conditioned discrete diffusion transformer for melody. The live demo is part of this site. | [slamduncaan747/Melody-Diffuser](https://github.com/slamduncaan747/Melody-Diffuser) |
| **Otto** | An adaptive poker AI: self-play CFR, a Bayesian opponent model and a PPO-trained exploitation layer, all in the browser. | [slamduncaan747/Poker-rl](https://github.com/slamduncaan747/Poker-rl) |

This repo is only the website. Each project's model code lives in its own repo.

## Pages

| Route | |
|---|---|
| `/` | Home: who I am, featured projects with something live in each, more projects, background, contact |
| `/melody-diffuser` | Melody Diffuser demo: draw a shape (or use the webcam) → generation → piano-roll playback. `?g=` takes a drawn shape as 64 digits, which is how the home page hands one over |
| `/melody-diffuser/write-up` | How Melody Diffuser works |
| `/otto` | Otto, with tabs for Play, Your style, Arena and Write-up (`?view=you`, `arena`, `how`) |
| `/api/generate` | Server route that calls the Melody Diffuser model on Replicate |

`/contact` and `/research` from the old site redirect to their new homes.

Otto is its own app, deployed from the Poker-rl repo. On `/otto` it runs in an iframe in its paper theme with its own navigation hidden (`?embed&theme=paper&nav=0`); the project bar's tabs switch its views over `postMessage`, and it reports view changes back so the tabs and URL stay in sync.

## Add a project

Add an entry to `PROJECTS` in `lib/projects.ts`. That gives it a section on the home page and a link in the footer. Put a picture or a short muted video in `public/` and point `media` at it:

```ts
{
  slug: "my-game",
  name: "My Game",
  kind: "Browser game",
  tagline: "One line that says what it does.",
  summary: "Two or three sentences: the problem, what is hard about it, what you built.",
  accent: "var(--cobalt)",
  theme: "paper",   // "ink" for a dark band
  layout: "split",  // "wide" gives the visual the full width
  facts: [{ value: "60 fps", label: "on a five-year-old phone" }], // up to three
  stack: ["TypeScript", "three.js"],
  action: "Play it",
  tabs: [{ id: "play", label: "Play", href: "/my-game" }], // add { label: "Write-up", ... } for a "How it works" link
  links: [{ label: "Code", href: "https://github.com/..." }],
  media: { type: "image", src: "/my-game.webp", alt: "What the picture shows", width: 1600, height: 1000 },
}
```

- For something interactive instead of a picture, add a component to `components/home/visuals.tsx` under the same slug.
- A smaller project goes in `MORE_PROJECTS` in the same file; `href` is optional.
- Awards, education and work history are in `lib/about.ts`. Keep them in step with `public/resume.pdf`.

## Where the live pieces get their data

- **Piano roll and drawing pad** use one real run of Melody Diffuser (`lib/melody-sample.ts`). The noise slider follows the model's own training schedule (`lib/diffusion.ts`).
- **The Otto chart** is read from Otto's trained weights by `scripts/otto-river.ts`, which writes `lib/data/otto-river.json`. Run it again if Otto is retrained; the command is at the top of the script.
- **The link preview** (`app/opengraph-image.png`) is a still of the home page.

## Develop

```bash
npm install
cp env.example .env.local   # REPLICATE_API_TOKEN for the Melody Diffuser demo; NEXT_PUBLIC_OTTO_URL to use a local Otto
npm run dev                 # http://localhost:3000
```

## Deploy (Vercel)

1. Import this repo as a Vercel project (framework: Next.js, no build settings to change).
2. Add the environment variable `REPLICATE_API_TOKEN` (the same token the current dl8ai.com project uses).
3. Move the `dl8ai.com` and `www.dl8ai.com` domains from the old `dl-8-ai` project to this one.


## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · MediaPipe Hands · Tone.js · Replicate
