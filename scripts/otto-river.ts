/**
 * Builds lib/data/otto-river.json, the data behind the Otto chart on the home
 * page: how often Otto bets one river spot with every strength of hand, after
 * it has spent a session learning each type of player.
 *
 * Runs Otto's own engine and trained weights, so it needs a checkout of
 * https://github.com/slamduncaan747/Poker-rl with `npm install` done:
 *
 *   cd ../Poker-rl && npx tsx ../DL8-AI-Portfolio/scripts/otto-river.ts . ../DL8-AI-Portfolio/lib/data/otto-river.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [repo = ".", out = "otto-river.json"] = process.argv.slice(2);
const HANDS = 200; // hands Otto watches before the policy is read
const SESSIONS = 24; // independent sessions averaged per player type
const BUCKETS = 32; // river hand-strength buckets, weakest to strongest
const PLAYERS = ["station", "maniac", "nit", "scared"];
/** Otto on the button: raises, is called, bets the flop and turn, is called, then is checked to on the river. */
const LINE = ["hc", "khc", "khc", "k"];

async function main() {
  const E = await import(pathToFileURL(resolve(repo, "packages/engine/src/index.ts")).href);
  const read = (f: string) => JSON.parse(readFileSync(resolve(repo, "apps/web/public/models", f), "utf8"));
  const blueprint = new E.Blueprint(read("blueprint.json"));
  const exploit = read("exploit.json");
  const rng = new E.Rng(747);
  const model = () => new E.OpponentModel(exploit.baseline, E.PRIOR_STRENGTH, exploit.baselineBetSize);

  /** Chance of betting with each strength bucket in the river spot, for one Otto. */
  const riverBets = (otto: { policy: (s: unknown, r: unknown) => { result: { groupP: number[] } } }) =>
    Array.from({ length: BUCKETS }, (_, bucket) => {
      const s = new E.HUNLState(E.randomDeal(rng), 0);
      for (const street of LINE)
        for (const code of street) {
          const a = E.abstractActions(s).find((x: { code: string }) => x.code === code);
          if (!a) throw new Error(`No ${code} here`);
          s.apply(a.action, a.code);
        }
      (otto as unknown as { bucketFor: () => number }).bucketFor = () => bucket;
      const { groupP } = otto.policy(s, rng).result;
      return groupP[2] + groupP[3]; // small and big bets
    });

  const round = (xs: number[]) => xs.map((x) => Math.round(x * 1000) / 1000);
  const equilibrium = round(riverBets(new E.AIAgent(blueprint, null, { lambda: 0 }, model())));

  const players = PLAYERS.map((id) => {
    const sum = new Array(BUCKETS).fill(0);
    for (let k = 0; k < SESSIONS; k++) {
      const learned = model();
      const otto = new E.AIAgent(blueprint, E.loadActor(exploit), { lambda: 1, sampling: E.TRAINING_SAMPLING }, learned);
      const villain = new E.StyleAgent(E.ARCHETYPES[id]);
      for (let h = 0; h < HANDS; h++) E.playHand([otto, villain], E.randomDeal(rng), h % 2, rng);
      const reader = new E.AIAgent(blueprint, E.loadActor(exploit), { lambda: 1 }, learned);
      riverBets(reader).forEach((x, i) => (sum[i] += x / SESSIONS));
    }
    const name = E.ARCHETYPES[id].name;
    const row = exploit.evaluation.find((r: { opponent: string }) => r.opponent === name);
    return { id, name, bets: round(sum), equilibriumWin: row.gto, equilibriumCI: row.gtoCI, ottoWin: row.exploit, ottoCI: row.exploitCI };
  });

  writeFileSync(out, JSON.stringify({ hands: HANDS, sessions: SESSIONS, evalHands: exploit.evaluation[0].hands, equilibrium, players }, null, 1) + "\n");
  const show = (xs: number[]) => xs.map((x) => String(Math.round(x * 100)).padStart(4)).join("");
  console.log("equilibrium", show(equilibrium));
  for (const p of players) console.log(p.id.padEnd(11), show(p.bets), p.equilibriumWin, p.ottoWin);
}

main();
