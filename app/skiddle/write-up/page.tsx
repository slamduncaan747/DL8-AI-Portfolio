import type { Metadata } from "next";
import Link from "next/link";
import { DemoBar } from "@/components/DemoBar";
import { Article, Facts, Sec, Table } from "@/components/WriteUp";
import { demo } from "@/lib/demos";
import { SKIDDLE } from "@/lib/site";

export const metadata: Metadata = {
  title: "How Skiddle's AI learned to ski",
  description: "Reinforcement learning on a browser game's own physics: what the skier sees, how it is scored, the loophole it found and how it was closed.",
};

export default function SkiddleWriteUp() {
  return (
    <>
      <DemoBar demo={demo("skiddle")} active="write-up" />
      <Article title="How the skier learned" subtitle="Skiddle is a daily ski race that runs in the browser. Its AI was trained on the same code that runs the game, and races under the same rules.">
        <Facts
          items={[
            ["98", "numbers it sees"],
            ["9", "moves to choose from"],
            ["20", "decisions a second"],
            ["30,345", "weights"],
          ]}
        />

        <Sec title="Training on the real game">
          <p>
            Copying a game&rsquo;s physics into Python is the usual way to train an agent, and the copy is usually a little wrong. Here nothing was copied. A Python trainer (PPO, in PyTorch) talks to a Node process that runs the game&rsquo;s own ski controller and clock, 64 skiers at a time. The finished network is saved as a JSON file, and the game runs it with a few lines of JavaScript.
          </p>
        </Sec>

        <Sec title="What it sees">
          <p>
            It gets no picture. Three game ticks at a time it reads 98 numbers: its speed, slip and edge pressure, where the lane goes 10, 25 and 45 metres ahead, the next jump or fork, and a coarse grid of the snow in front. It answers with a direction and a stance: left, straight or right, and glide, tuck or brake. It is never told which track it is on, so one network has to ski them all.
          </p>
        </Sec>

        <Sec title="The score is the clock">
          <pre className="whitespace-pre-wrap">{`reward = distance / 25 m/s  -  time  -  2 × penalties  +  shaping`}</pre>
          <p>
            Added up over a run, that is how many seconds the skier beat a steady 25 m/s by. A fall or a missed gate costs it the same two seconds it costs a player. What the network is paid for and what the leaderboard shows are the same thing. Shaping adds a pull towards the next gate, on courses that have them, and a tiny cost for flicking from left to right.
          </p>
        </Sec>

        <Sec title="The loophole it found">
          <p>
            Early on, one run learned to tuck straight down the left edge of a slalom. That passes every red gate, misses every blue one, and is quick. Giving it up for a real slalom line costs time before it pays, so the network never did. More random exploration didn&rsquo;t help. A harsher penalty made things worse: the skier learned to crawl.
          </p>
          <p>
            Two fixes looked promising. One ends the run at a missed gate for the first stretch of training, with the rest of the course charged at a set pace so that crashing out never pays. The other starts the network off by copying the key presses of the best scripted skiers, then lets it improve on them. Three runs of each settled it:
          </p>
          <Table
            head={["On the slalom, after 2 million decisions", "Gates missed, in each of three runs"]}
            rows={[
              ["Plain PPO", "4, 4 and 0"],
              ["A missed gate ends the run at first", "0, 3 and 3"],
              ["Copy first, then improve", "0, 0 and 0"],
            ]}
          />
          <p>
            Punishing the shortcut only works if the skier gets lucky. Starting close to a decent line works every time. The skier in the game was trained with both.
          </p>
        </Sec>

        <Sec title="Where it stands">
          <p>
            The game kept changing underneath it. Gates went, walls became rough snow, and the list of tracks was replaced more than once. The skier was never started over: each time, the last network was tuned on the new version for a few million steps. It has made about 42 million decisions in training so far.
          </p>
          <Table
            head={["Test", "Result"]}
            rows={[
              ["The nine daily tracks, both ways round", "no falls: 10 gold, 7 silver and 1 bronze medal"],
              ["Each track against 20 scripted rivals", "1st on seven of the nine"],
              ["Knife Edge, 20 rivals", "2nd, 0.03 s behind"],
              ["Frozen Lake, 20 rivals", "3rd, 0.06 s behind"],
              ["30 tracks it had never seen", "finished all 30, beat the best scripted skier on 5"],
            ]}
          />
          <p>
            It still has blind spots. Trees reach it only through the coarse grid, so it clips a few in Larch Woods, and it cannot tell which edges of a track drop away. On new tracks the best scripted skier, which follows a planned racing line, is about two seconds quicker on average.
          </p>
        </Sec>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/skiddle/watch" className="btn btn-primary">
            Watch it race
          </Link>
          <Link href="/skiddle" className="btn btn-ghost">
            Race it yourself
          </Link>
          <a href={`${SKIDDLE.app}ai.html`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            Charts and training curves
          </a>
          <a href={`${SKIDDLE.code}/tree/main/rl`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            Training code
          </a>
        </div>
      </Article>
    </>
  );
}
