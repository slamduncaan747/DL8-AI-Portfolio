import { Footer } from "@/components/Footer";
import { Links } from "@/components/Links";
import { SiteBar } from "@/components/SiteBar";
import { Band } from "@/components/lab/Band";
import { LatteSteps } from "@/components/lab/LatteSteps";
import { NoiseRoll } from "@/components/lab/NoiseRoll";
import { OrbitLoop } from "@/components/lab/OrbitLoop";
import { OttoRiver } from "@/components/lab/OttoRiver";
import { RaceReplay } from "@/components/lab/RaceReplay";
import { SightTest } from "@/components/lab/SightTest";
import { Wall } from "@/components/lab/Wall";
import { SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteBar active="projects" line="I train models and build the software around them." />
      <main>
        <Wall />

        <section aria-labelledby="intro" className="container grid gap-x-16 gap-y-8 py-[clamp(56px,6vw,96px)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <h1 id="intro" className="max-w-[20ch] text-[clamp(2rem,3.9vw,3.5rem)] leading-[1.04]">
            Machine learning and software by Duncan Larzelere
          </h1>
          <div>
            <p className="text-[19px] leading-[1.5]">
              I study honors mathematics and computer science at the University of Michigan. My work is mostly in reinforcement learning and generative models. Every project here runs in your browser.
            </p>
            <p className="mt-4 font-[620]">{SITE.looking}</p>
            <Links className="mt-7" />
          </div>
        </section>

        <Band slug="ping-pong" title="Playing ping pong from camera images" intro="The arm is never told where the ball is. It gets two small, delayed camera pictures and has to estimate position, speed and spin. Dim the lights to see how far that holds up.">
          <SightTest />
        </Band>
        <Band slug="barista-bench" title="Can an AI model run a coffee bar?" intro="BaristaBench is a robotics benchmark and reinforcement learning environment. A model gets camera images, sounds and an order, and moves a two-armed robot itself. There is no “make latte” command. Here is one latte, step by step.">
          <LatteSteps />
        </Band>
        <Band slug="melody-diffuser" title="Writing melodies with discrete diffusion" intro="The model starts from random notes and removes the noise over 64 steps. This is one of its melodies. Drag the slider to put noise back in, then play the result.">
          <NoiseRoll className="mt-10 flex flex-col [&>div:first-child]:min-h-[clamp(240px,27vw,420px)]" />
        </Band>
        <Band slug="otto" title="Adapting to an opponent at poker" intro="Otto starts from an equilibrium strategy learned through self-play, then shifts it as it learns how you play. Pick an opponent to see how its betting changes.">
          <div className="container mt-10">
            <OttoRiver />
          </div>
        </Band>
        <Band slug="orbit" title="Building songs by text and voice" intro="Describe a sound and Orbit starts an instrument. Each request after that adds a part or changes one, and the disc shows every note as it plays.">
          <OrbitLoop />
        </Band>
        <Band slug="skiddle" title="Learning to race on the game’s own physics" intro="The rival trains on the code that runs the game, so nothing is lost between training and play. It finishes first against 20 scripted skiers on seven of the nine tracks.">
          <RaceReplay />
        </Band>
      </main>
      <Footer />
    </>
  );
}
