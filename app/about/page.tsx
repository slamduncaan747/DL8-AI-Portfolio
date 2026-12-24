import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Links } from "@/components/Links";
import { SiteBar } from "@/components/SiteBar";
import { COURSES, EDUCATION, EXPERIENCE, HIGHLIGHTS, MORE_PROJECTS, SKILLS } from "@/lib/about";
import { DEMOS } from "@/lib/demos";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Duncan Larzelere studies honors mathematics and computer science at the University of Michigan and works on reinforcement learning and generative models.",
};

/** One part of the page: its heading on the left, its rows on the right. */
function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-x-16 gap-y-5 border-t-2 border-[var(--ink)] pb-16 pt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] lg:pb-20">
      <h2 id={id} className="text-[1.5rem]">
        {title}
      </h2>
      <div>{children}</div>
    </section>
  );
}

function Rows({ rows }: { rows: Array<{ what: ReactNode; detail: string; when: string; note?: string }> }) {
  return (
    <ul className="-mt-5 lg:-mt-4">
      {rows.map((r, i) => (
        <li key={i} className="grid gap-x-8 gap-y-1 border-b border-[var(--line)] py-5 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto]">
          <h3>{r.what}</h3>
          <p className="text-[16px] tabular-nums text-[var(--ink-3)] max-sm:order-first">{r.when}</p>
          <p className="max-w-[68ch] text-[var(--ink-2)]">{r.detail}</p>
          {r.note && <p className="text-[16px] text-[var(--ink-3)] sm:col-start-1">{r.note}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function AboutPage() {
  return (
    <>
      <SiteBar active="about" />
      <main>
        <div className="flex h-2" aria-hidden="true">
          {DEMOS.map((d) => (
            <span key={d.slug} className="flex-1" style={{ background: d.color }} />
          ))}
        </div>

        <section className="container grid gap-x-16 gap-y-8 pb-16 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:pb-24">
          <h1 className="text-[clamp(2.5rem,5.2vw,4.5rem)]">
            Duncan
            <br />
            Larzelere
          </h1>
          <div className="grid gap-4 text-[18.5px] leading-[1.55]">
            <p>
              I study honors mathematics and computer science at the University of Michigan. I work on machine learning, mostly reinforcement learning and generative models, and I build the software that lets people use what I train.
            </p>
            <p>
              Recent projects include BaristaBench, a robotics benchmark where AI models have to run a coffee bar, a robot arm that plays ping pong from camera images, a 32M-parameter diffusion model for melodies, and a poker AI that adapts to its opponents.
            </p>
            <p>
              Before Michigan I took university mathematics at Michigan State while in high school, founded a small game studio, and built web products for clients. Outside of work I enjoy poker, chess, water skiing and classical music.
            </p>
            <p className="font-[620]">{SITE.looking}</p>
            <Links className="mt-3" />
          </div>
        </section>

        <section aria-label="Highlights" className="bg-[var(--shade)]">
          <ul className="container grid gap-x-10 gap-y-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title}>
                <p className="font-display text-[22px] font-[740] leading-tight tracking-[-0.02em]">{h.title}</p>
                <p className="mt-2 max-w-[32ch] leading-snug text-[var(--ink-2)]">{h.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="container pt-16 lg:pt-24">
          <Part id="education" title="Education">
            <Rows rows={EDUCATION} />
          </Part>
          <Part id="courses" title="Coursework">
            <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
              {COURSES.map((c) => (
                <div key={c.term}>
                  <h3 className="pb-2">{c.term}</h3>
                  <ul>
                    {c.rows.map(([code, title]) => (
                      <li key={title} className="flex gap-4 border-t border-[var(--line)] py-2.5 leading-snug">
                        {code && <span className="w-[5.6em] shrink-0 tabular-nums text-[var(--ink-3)]">{code}</span>}
                        {title}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Part>
          <Part id="experience" title="Experience">
            <Rows rows={EXPERIENCE} />
          </Part>
          <Part id="more" title="Other projects">
            <Rows
              rows={MORE_PROJECTS.map((p) => ({
                what: p.href ? (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="textlink">
                    {p.name}
                  </a>
                ) : (
                  p.name
                ),
                detail: p.summary,
                when: p.year,
                note: p.stack,
              }))}
            />
          </Part>
          <Part id="skills" title="Skills">
            <dl className="-mt-3">
              {SKILLS.map(([k, v]) => (
                <div key={k} className="grid gap-x-8 border-b border-[var(--line)] py-3.5 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="font-[620]">{k}</dt>
                  <dd className="text-[var(--ink-2)]">{v}</dd>
                </div>
              ))}
            </dl>
          </Part>
        </div>

        <section id="contact" aria-labelledby="contact-title" className="on-white-ink bg-[#121212]">
          <div className="container flex flex-wrap items-baseline justify-between gap-x-16 gap-y-4 py-14 lg:py-20">
            <h2 id="contact-title">Contact</h2>
            <a href={`mailto:${SITE.email}`} className="textlink max-w-full break-words text-[clamp(1.125rem,2.2vw,1.625rem)]">
              {SITE.email}
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
