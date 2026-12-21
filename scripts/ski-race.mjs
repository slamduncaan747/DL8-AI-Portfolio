/**
 * Writes the race shown on the home page: Skiddle's trained AI against twenty
 * scripted skiers on Larch Woods, simulated with the game's own code. The
 * same race prints in the terminal with
 *   node rl/race.mjs --policy rl/policies/allround.json --course larch-woods --bots 20
 *
 *   node scripts/ski-race.mjs ../Skidle
 *
 * public/ski-race.json   every skier's path, a few points a second, and when the AI hits a tree
 * public/ski-hill.webp   the hill from above, shaded from the course's real terrain (needs ffmpeg)
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repo = resolve(process.argv[2] ?? "../Skidle");
const load = (file) => import(pathToFileURL(`${repo}/src/opponents/${file}`).href);
const { courseByName } = await load("Courses.mjs");
const { BotDriver } = await load("BotDriver.mjs");
const { PolicyDriver } = await load("PolicyDriver.mjs");
const { makeField } = await load("Personas.mjs");
const { simulateRun } = await load("Field.mjs");

const course = courseByName("larch-woods");
const HZ = 5;
const EVERY = 20 / HZ; // the game records 20 positions a second

const racer = (name, run) => {
  // decimetres, as steps from the point before: x, then distance down the hill
  const path = [];
  let px = 0;
  let pd = 0;
  const add = ([x, , z]) => {
    const qx = Math.round(x * 10);
    const qd = Math.round(-z * 10);
    path.push(qx - px, qd - pd);
    px = qx;
    pd = qd;
  };
  for (let f = 0; f < run.ghost.length; f += EVERY) add(run.ghost[f]);
  add(run.ghost.at(-1));
  return { name, time: +run.total.toFixed(2), path };
};

const policy = JSON.parse(readFileSync(`${repo}/rl/policies/allround.json`, "utf8"));
const ai = simulateRun(course, new PolicyDriver(course, policy));
const racers = [racer("AI", ai)];
for (const persona of makeField(7, 20)) racers.push(racer(persona.name, simulateRun(course, new BotDriver(course, persona))));

// a tree costs a skier a third of its speed at once, so the hits show up in the recorded path
const speed = ai.ghost.map(([x, , z], i, g) => (i ? Math.hypot(x - g[i - 1][0], z - g[i - 1][2]) * 20 : 0));
const hits = speed.flatMap((v, i) => (i > 20 && v < speed[i - 1] * 0.8 ? [i / 20] : []));
if (hits.length !== ai.hits) throw new Error(`Found ${hits.length} tree hits in the path; the game counted ${ai.hits}`);

// the hill, lit from the upper left; height is measured against the fall line so only the shape shows
const X0 = -78;
const X1 = 52;
const PX = 3; // pixels per metre
const w = Math.round((course.length + 60) * PX);
const h = (X1 - X0) * PX;
const D0 = -20;
const rgb = Buffer.alloc(w * h * 3);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const LIT = [255, 255, 255];
const SHADE = [150, 183, 219];
for (let i = 0; i < w; i++) {
  const d = D0 + (i + 0.5) / PX;
  for (let j = 0; j < h; j++) {
    const x = X0 + (j + 0.5) / PX; // downhill runs left to right, so a skier's right is down the page
    const e = 0.6;
    const height = (u, v) => course.getTerrainHeight(u, -v);
    const dx = (height(x + e, d) - height(x - e, d)) / (2 * e);
    // along the hill, only what stands out from the general slope
    const dd = (height(x, d + e) - height(x, d - e)) / (2 * e) - (height(x, d + 14) - height(x, d - 14)) / 28;
    const light = (dx * 0.5 + dd * 0.55 + 0.8) / Math.hypot(dx, dd, 1) / 0.8;
    const groomed = course.edgeDistance(x, d) <= 0.5;
    let c = mix(LIT, SHADE, Math.max(0, Math.min(1, (1 - light) * 0.9 + (groomed ? 0 : 0.28))));
    if (course.inGap?.(x, d)) c = [74, 118, 166];
    rgb.set(c.map(Math.round), (j * w + i) * 3);
  }
}
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-i", "-", "-c:v", "libwebp", "-quality", "72", "public/ski-hill.webp"], { input: rgb });

const data = {
  course: course.name,
  length: course.length,
  hz: HZ,
  hill: { x0: X0, x1: X1, d0: D0, d1: D0 + w / PX },
  // x, distance, height, and 1 for a larch, which is gold; the trunks a skier can hit are among them
  trees: course.art.placements.filter((p) => p.prop === "pine" || p.prop === "larch").filter((p) => p.x > X0 - 4 && p.x < X1 + 4).map((p) => [+p.x.toFixed(1), Math.round(p.d), Math.round(p.h), p.prop === "larch" ? 1 : 0]),
  rocks: course.trees.filter((t) => t.kind !== "tree").map((t) => [+t.x.toFixed(1), +(-t.z).toFixed(1), t.r]),
  jumps: course.jumps.map((j) => [+j.x.toFixed(1), j.d, +j.half.toFixed(1)]),
  hits,
  racers,
};
writeFileSync("public/ski-race.json", JSON.stringify(data));
console.log(racers.map((r) => `${r.time.toFixed(2)}  ${r.name}`).sort().slice(0, 6).join("\n"));
