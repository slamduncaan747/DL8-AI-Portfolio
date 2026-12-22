/**
 * Copies Orbit into this site, which hosts it at /orbit. Run it again after
 * changing Orbit, and commit what it writes.
 *
 *   node scripts/sync-orbit.mjs ../orbit
 *
 * public/orbit-app/       the browser app, as it is in the Orbit repo but for the edits below
 * lib/orbit/worker.mjs    the server side, called by app/api/orbit/[action]/route.ts
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const repo = resolve(process.argv[2] ?? "../orbit");
const app = "public/orbit-app";
rmSync(app, { recursive: true, force: true });
cpSync(`${repo}/web`, app, { recursive: true });

/** Every edit must find its text, so a change in Orbit can't quietly undo one. */
const edit = (file, changes) => {
  let text = readFileSync(`${app}/${file}`, "utf8");
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw Error(`${file} no longer contains: ${from}`);
    text = text.replaceAll(from, to);
  }
  writeFileSync(`${app}/${file}`, text);
};
// its API lives under /api/orbit here, and the repo's source isn't offered for download
// and there is no Orbit Plan here, so its terms, billing page and link previews don't come along
edit("cloud.js", [
  ["'/api/", "'/api/orbit/"],
  ["<a href=/terms target=_blank>Terms</a> and <a href=/privacy target=_blank>privacy</a> apply to both options.", "<a href=/orbit/write-up target=_blank>How your key is used</a>."],
]);
edit("app.js", [
  ["<button id=sourceZip>Save source ZIP</button>", ""],
  ["$('sourceZip').onclick=", "if($('sourceZip'))$('sourceZip').onclick="],
]);
// it redraws its whole canvas about 48 times a second; fewer pixels keep that smooth on sharp screens
edit("visual.js", [["Math.sqrt(8400000/(w*h))", "Math.sqrt(3200000/(w*h))"]]);

// two megabytes of brass and woodwind samples load beside the page; Orbit falls back to its other sounds until they arrive
edit("index.html", [
  ["<script src=winds.js></script>", "<script src=winds.js async></script>"],
  ["{{SITE}}/og.png", "https://www.dl8ai.com/opengraph-image.png"],
  ["{{SITE}}/", "https://www.dl8ai.com/orbit"],
  ["/favicon.svg", "favicon.svg"],
  ["/geist.woff2", "geist.woff2"],
  ["<button id=billing>Plan and billing</button>", ""],
  ["<a href=/terms>Terms</a><a href=/privacy>Privacy</a><a href=/credits>", "<a href=credits.html target=_blank>"],
]);
edit("style.css", [["/geist.woff2", "geist.woff2"]]);

// the sound credits are part of the licence of the built-in instruments
for (const file of ["credits.html", "site.css", "favicon.svg", "geist.woff2"]) cpSync(`${repo}/site/${file}`, `${app}/${file}`);
edit("credits.html", [["href=/favicon.svg", "href=favicon.svg"], ["href=/site.css", "href=site.css"], ["href=/>", "href=/orbit>"], ["<a href=/terms>Terms</a><a href=/privacy>Privacy</a><a href=/credits>Sound credits</a><a data-support hidden>Contact</a>", ""], ["<script src=/site.js></script>", ""]]);
edit("site.css", [["/geist.woff2", "geist.woff2"]]);

const guide = new Function(readFileSync(`${repo}/web/composer.js`, "utf8").match(/const composerGuide=`[^`]*`/)[0] + ";return composerGuide")();
mkdirSync("lib/orbit", { recursive: true });
writeFileSync(
  "lib/orbit/worker.mjs",
  `// Written by scripts/sync-orbit.mjs from Orbit's worker.mjs. Edit it there.\n/* eslint-disable */\nconst guide=${JSON.stringify(guide)},sourceFiles={},page=''\n${readFileSync(`${repo}/worker.mjs`, "utf8")}`,
);
console.log("Orbit copied from", repo);
