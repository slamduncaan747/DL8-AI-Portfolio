import type { Metadata } from "next";
import Link from "next/link";
import { DemoBar } from "@/components/DemoBar";
import { Article, Facts, Sec } from "@/components/WriteUp";
import { demo } from "@/lib/demos";

export const metadata: Metadata = {
  title: "How Orbit works",
  description: "A browser music studio where the picture is the instrument, and a language model writes scores that play while they arrive.",
};

export default function OrbitWriteUp() {
  return (
    <>
      <DemoBar demo={demo("orbit")} active="write-up" />
      <Article title="How Orbit works" subtitle="A music studio in the browser. You say what you want, it plays, and the picture of the song is also the thing you edit.">
        <Facts
          items={[
            ["32", "bars and parts, at most"],
            ["1 turn", "is up to eight bars"],
            ["1 undo", "per idea, however big"],
            ["0", "packages to install"],
          ]}
        />

        <Sec title="The picture is the instrument">
          <p>
            Each part of the song is a ring, and every point on it is a note. Drag a note to change its beat and pitch; it snaps to the key. Double-click a ring to add one. Click a chord on the rim to change the harmony. Pull the glowing core down to sink the whole mix under a filter, and let go to spring it back.
          </p>
        </Sec>

        <Sec title="Two ways to ask">
          <p>
            Plain requests such as a style, a tempo or &ldquo;add a bass&rdquo; are read by a parser in the page, so they work at once and cost nothing. For anything looser, connect Claude with your own API key. It gets the song in a compact notation and a composing guide, and answers with an actual score: motifs, dynamics and the notes.
          </p>
        </Sec>

        <Sec title="Playing a song before it is finished">
          <p>
            A full arrangement can take a language model a while to write. Orbit doesn&rsquo;t wait. The score streams in, and each part starts playing as soon as that part is complete, on the next beat or bar. The song on screen only changes for good when the whole score has arrived and passed its checks, and then it counts as one step to undo.
          </p>
          <p>If you can&rsquo;t decide, Three takes asks for three directions at once and lets you hear each in place.</p>
        </Sec>

        <Sec title="Singing to it">
          <p>
            You can also hum a line. Orbit tracks the pitch in the browser, works out a key and tempo, and turns it into notes you can correct by dragging. Your voice stays on your device; the model only ever sees the notes.
          </p>
        </Sec>

        <Sec title="Your key">
          <p>
            If you connect Claude here, your key goes with each request through this site&rsquo;s server to Anthropic, and the server doesn&rsquo;t keep it. The page forgets it when you leave unless you tick Remember on this device. Requests are billed to your own account.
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
