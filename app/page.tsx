import Link from "next/link";
import { NoiseRoll } from "@/components/home/NoiseRoll";
import { ProjectSection } from "@/components/home/ProjectSection";
import { BACKGROUND, HIGHLIGHTS } from "@/lib/about";
import { MORE_PROJECTS, PROJECTS } from "@/lib/projects";
import { SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <section className="on-cobalt flex min-h-[calc(100svh-64px)] flex-col justify-between">
        <div className="container grid items-end gap-x-12 gap-y-8 pb-10 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,370px)]">
          <h1 className="display max-w-[13.5ch]">I build AI from scratch and put it in your hands.</h1>
          <div className="lg:pb-2">
            <p className="max-w-[50ch] text-[clamp(1.0625rem,1.4vw,1.1875rem)] leading-[1.45] text-white/90">
              I&rsquo;m {SITE.author}, a math and computer science student at the University of Michigan. I train the models, write the engines and ship the apps around them.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={SITE.resume} target="_blank" rel="noopener" className="btn btn-white">
                Résumé
              </a>
              <a href={`mailto:${SITE.email}`} className="btn btn-ghost">
                Email me
              </a>
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-end">
          <p className="container pb-4 text-[15.5px] text-white/90">
            My model{" "}
            <Link href="/melody-diffuser" className="textlink text-white">
              Melody Diffuser
            </Link>{" "}
            wrote this one, starting from noise.
          </p>
          <NoiseRoll className="flex flex-1 flex-col" />
        </div>
      </section>

      <section aria-label="Highlights" className="border-b border-[var(--line)] bg-[var(--surface)]">
        <ul className="container grid gap-x-10 gap-y-6 py-9 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((h) => (
            <li key={h.title}>
              <p className="text-[19px] font-[660] tracking-[-0.01em]">{h.title}</p>
              <p className="mt-1 text-[15.5px] leading-snug text-[var(--ink-2)]">{h.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <div id="work" className="scroll-mt-4">
        {PROJECTS.map((p) => (
          <ProjectSection key={p.slug} project={p} />
        ))}
      </div>

      <section aria-labelledby="more" className="container py-20 sm:py-28">
        <h2 id="more">More projects</h2>
        <ul className="mt-10 border-t border-[var(--line)]">
          {MORE_PROJECTS.map((p) => (
            <li key={p.name} className="grid gap-x-10 gap-y-2 border-b border-[var(--line)] py-6 md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_5.5rem]">
              <h3>
                {p.href ? (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="textlink">
                    {p.name}
                  </a>
                ) : (
                  p.name
                )}
              </h3>
              <div>
                <p className="text-[var(--ink-2)]">{p.summary}</p>
                <p className="mt-1.5 text-[15px] text-[var(--ink-3)]">{p.stack}</p>
              </div>
              <p className="order-first text-[15px] tabular-nums text-[var(--ink-3)] md:order-none md:text-right">{p.year}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" aria-labelledby="about-title" className="scroll-mt-4 bg-[var(--shade)]">
        <div className="container grid gap-x-16 gap-y-12 py-20 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 id="about-title">About</h2>
            <div className="mt-6 grid max-w-[52ch] gap-4 text-[18px]">
              <p>
                I trained Melody Diffuser in high school, where I was also taking university math at Michigan State, up to honors real analysis. Now I&rsquo;m in the Honors Program at the University of Michigan, studying mathematics and computer science.
              </p>
              <p>Before that I founded a small game studio and built web products for paying clients. Away from a keyboard it&rsquo;s poker, chess, water skiing and classical music.</p>
            </div>
            <a href={SITE.resume} target="_blank" rel="noopener" className="btn btn-primary mt-8">
              Read my résumé
            </a>
          </div>
          <div className="grid gap-10">
            {BACKGROUND.map((group) => (
              <div key={group.title} className="grid gap-x-8 gap-y-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                <h3>{group.title}</h3>
                <ul className="grid gap-3.5">
                  {group.rows.map((r) => (
                    <li key={r.what} className="flex flex-wrap items-baseline justify-between gap-x-6">
                      <span>
                        <span className="block font-[560]">{r.what}</span>
                        <span className="text-[15.5px] text-[var(--ink-2)]">{r.where}</span>
                      </span>
                      {r.when && <span className="text-[15.5px] tabular-nums text-[var(--ink-2)]">{r.when}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" aria-labelledby="contact-title" className="on-cobalt scroll-mt-4">
        <div className="container py-20 sm:py-28">
          <h2 id="contact-title" className="display text-[clamp(2.5rem,5.4vw,4.75rem)]">
            Hiring? Let&rsquo;s talk.
          </h2>
          <a href={`mailto:${SITE.email}`} className="textlink mt-8 inline-block max-w-full break-words text-[clamp(1.125rem,2.6vw,1.875rem)]">
            {SITE.email}
          </a>
          <ul className="mt-10 flex flex-wrap gap-3">
            {[
              ["Résumé", SITE.resume],
              ["LinkedIn", SITE.linkedin],
              ["GitHub", SITE.github],
              ["X", SITE.x],
            ].map(([label, href]) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
