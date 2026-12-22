import type { Metadata } from "next";
import Link from "next/link";
import { DemoBar } from "@/components/DemoBar";
import { Article, Facts, Sec } from "@/components/WriteUp";
import { demo } from "@/lib/demos";

export const metadata: Metadata = {
  title: "How Orbit works",
  description: "A browser music studio you talk to, where a language model writes scores that play while they arrive.",
};

export default function OrbitWriteUp() {
  return (
    <>
      <DemoBar demo={demo("orbit")} active="write-up" />
      <Article title="How Orbit works" subtitle="A music studio in the browser. You say, sing or whistle what you want, and it plays.">
        <Facts
          items={[
            ["32", "bars and parts, at most"],
            ["1 turn", "is up to eight bars"],
            ["1 undo", "per idea, however big"],
            ["0", "packages to install"],
          ]}
        />

        <Sec title="The picture is the song">
          <p>
            The song is pressed into a disc. Each instrument is a band of grooves and every mark is a note, so you can see what you are hearing. You change it by typing or speaking. A mood or one of the suggested openings starts one instrument, and each request after that adds one or changes what is there, without touching the tempo, chords or other parts.
          </p>
        </Sec>

        <Sec title="Keeping it in tune">
          <p>
            Every written note is fitted to the beat, the chord, the scale and the range of its instrument, and fitted again when the chords change. Ask for something dissonant or chromatic and it leaves the pitches alone.
          </p>
        </Sec>

        <Sec title="Two ways to ask">
          <p>
            Plain requests such as a style, a tempo or &ldquo;add a bass&rdquo; are read by a parser in the page, so they work at once and cost nothing. For anything looser, connect Claude, GPT or Gemini with your own API key. The model gets the song in a compact notation and a composing guide, and answers with an actual score: motifs, dynamics and the notes.
          </p>
        </Sec>

        <Sec title="Playing a song before it is finished">
          <p>
            A full arrangement can take a language model a while to write. Orbit doesn&rsquo;t wait. The score streams in, and each part starts playing as soon as that part is complete, on the next beat or bar. The song on screen only changes for good when the whole score has arrived and passed its checks, and then it counts as one step to undo.
          </p>
        </Sec>

        <Sec title="Singing or whistling to it">
          <p>
            You can also sing or whistle a line. Orbit tracks the pitch in the browser, and turns it into notes you can correct and play on another instrument. Your voice stays on your device; the model only ever sees the notes.
          </p>
        </Sec>

        <Sec title="Your key">
          <p>
            If you connect a model here, your key goes with each request through this site&rsquo;s server to Anthropic, OpenAI or Google, and the server doesn&rsquo;t keep it. The page forgets it when you leave unless you tick Remember on this device. Requests are billed to your own account.
          </p>
        </Sec>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/orbit" className="btn btn-primary">
            Open the studio
          </Link>
        </div>
      </Article>
    </>
  );
}
