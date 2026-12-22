import type { Metadata } from "next";
import { SiteBar } from "@/components/SiteBar";
import { BACKGROUND, HIGHLIGHTS, MORE_PROJECTS } from "@/lib/about";
import { DEMOS } from "@/lib/demos";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${SITE.author}`,
  description: "Duncan Larzelere builds AI demos from scratch and studies honors mathematics and computer science at the University of Michigan.",
};

const LINKS = [
  { label: "Résumé", href: SITE.resume },
  { label: "GitHub", href: SITE.github },
  { label: "LinkedIn", href: SITE.linkedin },
  { label: "X", href: SITE.x },
];

export default function AboutPage() {
  return (
    <>
      <SiteBar active="about" />
      <main>
        {/* the wall's colors, thin, so this still reads as the same place */}
        <div className="flex h-3" aria-hidden="true">
          {DEMOS.map((d) => (
            <span key={d.slug} className="flex-1" style={{ background: d.color }} />
          ))}
        </div>

        <section className="container grid gap-x-16 gap-y-10 pb-20 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:pb-28">
          <h1 className="text-[clamp(2.75rem,6.4vw,5.75rem)]">
            I&rsquo;m Duncan.
            <br />
            I&rsquo;m the whole lab.
          </h1>
          <div className="grid content-end gap-4 text-[19px] leading-[1.5]">
            <p>I train the models, write the engines and build the apps around them, so that anyone can open one and play with it.</p>
            <p>
              I&rsquo;m in the Honors Program at the University of Michigan, studying mathematics and computer science. Before that I took university math at Michigan State alongside high school, up to honors real analysis.
            </p>
            <p>I also founded a small game studio and built web products for paying clients. Away from a keyboard it&rsquo;s poker, chess, water skiing and classical music.</p>
            <p className="font-[620]">{SITE.looking}</p>
          </div>
        </section>

        <section aria-label="Highlights" className="bg-[var(--shade)]">
          <ul className="container grid gap-x-10 gap-y-8 py-14 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title}>
                <p className="font-display text-[25px] font-[740] leading-tight tracking-[-0.02em]">{h.title}</p>
                <p className="mt-2 max-w-[30ch] leading-snug text-[var(--ink-2)]">{h.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="background" className="container py-20 lg:py-28">
          <h2 id="background">Background</h2>
          <div className="mt-10 gap-x-14 lg:columns-2">
            {BACKGROUND.map((group) => (
              <div key={group.title} className="mb-12 break-inside-avoid">
                <h3 className="border-b-2 border-[var(--ink)] pb-2.5">{group.title}</h3>
                <ul>
                  {group.rows.map((r) => (
                    <li key={r.what} className="border-b border-[var(--line)] py-3.5">
                      <span className="block font-[560] leading-snug">{r.what}</span>
                      <span className="flex justify-between gap-6 text-[16px] text-[var(--ink-2)]">
                        {r.where}
                        {r.when && <span className="shrink-0 tabular-nums">{r.when}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="more" className="container pb-20 lg:pb-28">
          <h2 id="more">Also built</h2>
          <ul className="mt-10 border-t-2 border-[var(--ink)]">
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
                  <p className="mt-1.5 text-[16px] text-[var(--ink-3)]">{p.stack}</p>
                </div>
                <p className="order-first text-[16px] tabular-nums text-[var(--ink-3)] md:order-none md:text-right">{p.year}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="contact" aria-labelledby="contact-title" className="on-white-ink bg-[#121212]">
          <div className="container py-20 lg:py-28">
            <h2 id="contact-title" className="text-[clamp(2.5rem,5.4vw,4.75rem)]">
              Hiring? Write to me.
            </h2>
            <a href={`mailto:${SITE.email}`} className="textlink mt-8 inline-block max-w-full break-words text-[clamp(1.125rem,2.6vw,1.875rem)]">
              {SITE.email}
            </a>
            <ul className="mt-10 flex flex-wrap gap-3">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </>
  );
}
