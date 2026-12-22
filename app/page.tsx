import { Footer } from "@/components/Footer";
import { SiteBar } from "@/components/SiteBar";
import { Band } from "@/components/lab/Band";
import { OrbitLoop } from "@/components/lab/OrbitLoop";
import { NoiseRoll } from "@/components/lab/NoiseRoll";
import { OttoRiver } from "@/components/lab/OttoRiver";
import { RaceReplay } from "@/components/lab/RaceReplay";
import { SightTest } from "@/components/lab/SightTest";
import { Wall } from "@/components/lab/Wall";

export default function Home() {
  return (
    <>
      <SiteBar active="demos">
        <h1 className="font-sans text-[15.5px] font-[500] leading-snug tracking-normal min-[760px]:text-[17px]">Duncan Larzelere&rsquo;s one-person AI lab. Pick a demo and play with it.</h1>
      </SiteBar>
      <main>
        <Wall />
        <Band slug="ping-pong" title="Turn the lights down. It still finds the ball." link="Play against the arm">
          <SightTest />
        </Band>
        <Band slug="skiddle" title="The AI hits three trees and still wins." href="/skiddle/watch" link="Watch it race in 3D">
          <RaceReplay />
        </Band>
        <Band slug="orbit" title="Say what you want to hear. Or whistle it." link="Make a song">
          <OrbitLoop />
        </Band>
        <Band slug="otto" title="Play badly and it notices." link="Play Otto">
          <div className="container mt-10">
            <OttoRiver />
          </div>
        </Band>
        <Band slug="melody-diffuser" title="This tune started as noise. Put some back." link="Draw your own">
          <NoiseRoll className="mt-10 flex flex-col [&>div:first-child]:min-h-[clamp(240px,27vw,420px)]" />
        </Band>
      </main>
      <Footer />
    </>
  );
}
