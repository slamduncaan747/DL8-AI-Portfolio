import type { Metadata } from "next";
import Link from "next/link";
import { DemoBar } from "@/components/DemoBar";
import { Article, Facts, Sec, Table } from "@/components/WriteUp";
import { demo } from "@/lib/demos";

export const metadata: Metadata = {
  title: "How BaristaBench works",
  description: "A robotics benchmark and RL environment for AI models: what a model sees and sends, how a drink is scored, and how the reward was attacked and fixed.",
};

export default function BaristaBenchWriteUp() {
  return (
    <>
      <DemoBar demo={demo("barista-bench")} active="write-up" />
      <Article title="How BaristaBench works" subtitle="A robotics benchmark and reinforcement learning environment for AI models. The job is a shift behind a coffee bar.">
        <Facts
          items={[
            ["29 of 30", "drinks right, by a scripted expert"],
            ["17", "weaknesses found and fixed"],
            ["31", "scripted attacks, none rewarded"],
            ["14", "planted simulator bugs, none rewarded"],
          ]}
        />

        <Sec title="The job">
          <p>
            Customers walk up and order espressos, flat whites, lattes and americanos, some with syrup or a lid. The model has to grind, tamp, lock the portafilter, pull the shot, steam milk, pour and carry the cup to whoever ordered it. The bar is laid out differently every time, the grinder is a little out of adjustment, and some orders can&rsquo;t be made with what is in stock.
          </p>
        </Sec>

        <Sec title="What a model sees and sends">
          <p>
            It gets three camera images, the position and grip of its own hands, and the sounds in the room as text: a voice and its direction, a click, a hiss. It never gets the position of an object or a score.
          </p>
          <p>It answers with up to four commands at a time, such as this one from the tamping step:</p>
          <pre className="whitespace-pre-wrap">{`{"do": "hand", "arm": "right", "x": 0.1001, "y": 0.6346, "z": 1.0941,
 "yaw": -0.0003, "pitch": -0.1229, "roll": 0.0009, "speed": 0.08, "force": 60}`}</pre>
          <p>
            It can drive, move a gripper to a pose, set the seven joints of an arm, grip, wait, speak and keep notes. No command names an object or a step of a recipe.
          </p>
        </Sec>

        <Sec title="What is simulated">
          <p>
            The arms, the grip, the buttons, the grinder dial, the tamp and the portafilter&rsquo;s twist lock all run on contact physics in MuJoCo. A cup stays in the hand because of friction. Liquids, heat, slosh and extraction follow rules instead of a fluid simulation.
          </p>
        </Sec>

        <Sec title="The score">
          <pre className="whitespace-pre-wrap">{`right drink  0.7, plus up to 0.3 for speed
wrong drink  -0.1
no drink      0`}</pre>
          <p>
            The reward for a shift is the average over the orders that could be made. The clock keeps running while the model thinks: one second per call, plus a hundredth of a second per token.
          </p>
          <p>
            Two graders check every drink. One looks at what is in the cup when the customer takes it. The other never sees the simulator: it rebuilds the drink&rsquo;s history from a signed record and rejects any step it can&rsquo;t explain. If they disagree, the lower reward is paid and the shift is flagged for review.
          </p>
        </Sec>

        <Sec title="Trying to cheat it">
          <p>
            A model trained with reinforcement learning will find whatever pays, so I attacked the environment before training anything on it. The scripts serve old drinks, reuse coffee, swap customers, fling the arm and hide an empty cup under a lid. Another set breaks the simulator on purpose, to check that the graders notice. Each fix has a test. Some of what turned up:
          </p>
          <Table
            head={["Weakness", "Fix"]}
            rows={[
              ["A customer could take the cup from the robot’s grip, for full reward", "The second grader rejects hand movements that can’t have happened"],
              ["A blocked arm wound up like a spring and threw its load", "The target can lead the hand by 3 cm at most"],
              ["A full cup could be whipped around without spilling", "Liquid lags behind the cup and spills"],
              ["The speed bonus stopped at the expert’s pace", "Full marks now take twice that pace"],
            ].map(([a, b]) => [<span key="a" className="block sm:whitespace-normal">{a}</span>, b])}
          />
        </Sec>

        <Sec title="Where it stands">
          <Table
            head={["Agent", "Sees", "Average reward", "Drinks right", "Shifts passed"]}
            rows={[["Scripted expert", "exact positions", "0.91", "29 of 30", "7 of 8"]]}
          />
          <p>
            The expert is a program I wrote to prove the job can be done, tested on eight bars it wasn&rsquo;t tuned on. It is told where everything is, so it is a reference and not a model&rsquo;s score. No AI model has been scored yet. The harness for testing Claude on it is built.
          </p>
          <p>
            Some things are still open. I wrote both graders, so they could share a misunderstanding. Slosh, cooling and steam use assumed values that should be measured on a real machine. And the best test of the reward, training a model to exploit it, is still to come.
          </p>
        </Sec>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/barista-bench" className="btn btn-primary">
            Watch a latte being made
          </Link>
          <Link href="/barista-bench?view=drive" className="btn btn-ghost">
            Drive the robot
          </Link>
        </div>
      </Article>
    </>
  );
}
