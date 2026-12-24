/**
 * Copies BaristaBench's website into this site, which shows it at /barista-bench.
 * Run it again after changing the site in the coffee-bench repo, and commit what it writes.
 *
 *   node scripts/sync-barista.mjs ../coffee-bench
 *
 * Only site/ is copied. The graders, red team and layout generator stay in their own repo.
 */
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repo = resolve(process.argv[2] ?? "../coffee-bench");
const app = "public/barista-app";
rmSync(app, { recursive: true, force: true });
cpSync(`${repo}/site`, app, { recursive: true });

let page = readFileSync(`${app}/index.html`, "utf8");
/** Every edit must find its text, so a change in the original can't quietly undo one. */
const edit = (from, to) => {
  if (page.split(from).length !== 2) throw Error(`index.html should contain this once: ${from}`);
  page = page.replace(from, () => to);
};
// this site's bar already has the name, and the write-up covers what the closing section says
edit("<main><header><h1>BaristaBench</h1><p>A robotics benchmark for AI models.</p></header>", "<main>");
edit("main{min-height:100svh;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) 420px}", "main{min-height:100svh;display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr) 420px}");
const about = page.match(/<style>#about[\s\S]*?<\/section>/);
if (!about) throw Error("index.html no longer has its closing section");
edit(about[0], "");
// /barista-bench?view=drive opens on the sliders
edit("window.drv=()=>D;", "if(location.hash=='#drive')show(1);window.drv=()=>D;");
writeFileSync(`${app}/index.html`, page);

// what the home page shows beside each step: the messages the site itself plays back
const messages = JSON.parse(page.match(/const MSG=(\[.*\]);\n/)[1]);
const names = [...page.matchAll(/\['([A-Z][a-z ]+)',\d/g)].map((m) => m[1]);
if (names.length !== messages.length) throw Error(`${names.length} steps but ${messages.length} messages`);
writeFileSync(
  "lib/data/barista-steps.json",
  JSON.stringify(names.map((name, i) => ({ name, sent: messages[i][0][0], time: messages[i][1].time, sounds: messages[i][1].sounds, width: messages[i][1].width, force: messages[i][1].grip_force })), null, 1) + "\n",
);
console.log("BaristaBench copied from", repo);
