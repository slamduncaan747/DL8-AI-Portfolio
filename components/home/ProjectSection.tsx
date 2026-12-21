import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import { VISUALS } from "./visuals";

/** One featured project: what it is, three numbers, where to go, and something to look at or use. */
export function ProjectSection({ project: p }: { project: Project }) {
  const night = p.theme === "ink";
  const soft = night ? "text-[var(--chalk-2)]" : "text-[var(--ink-2)]";
  const wide = p.layout === "wide";

  const intro = (
    <div>
      <h2>{p.name}</h2>
      <p className="mt-4 text-[clamp(1.25rem,1.9vw,1.5rem)] font-[560] leading-[1.3]">{p.tagline}</p>
      <p className={`mt-4 max-w-[62ch] ${soft}`}>{p.summary}</p>
    </div>
  );
  const facts = (
    <dl className="grid gap-5">
      {p.facts.map((f) => (
        <div key={f.label} className={`grid items-baseline gap-4 ${wide ? "grid-cols-[9.6rem_minmax(0,1fr)]" : "grid-cols-[7rem_minmax(0,1fr)]"}`}>
          <dd className="figure whitespace-nowrap">{f.value}</dd>
          <dt className={`max-w-[36ch] text-[16px] leading-snug ${soft}`}>{f.label}</dt>
        </div>
      ))}
    </dl>
  );
  const links = (
    <div className="flex flex-wrap items-center gap-x-[1.35rem] gap-y-4">
      <Link href={p.tabs[0].href} className={`btn ${night ? "btn-otto" : "btn-primary"}`}>
        {p.action}
      </Link>
      {p.tabs
        .filter((t) => t.label === "Write-up")
        .map((t) => (
          <Link key={t.id} href={t.href} className="textlink">
            How it works
          </Link>
        ))}
      {p.links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="textlink">
          {l.label}
        </a>
      ))}
    </div>
  );
  const stack = <p className={`text-[15px] ${soft}`}>Built with {p.stack.join(", ")}.</p>;
  const visual = VISUALS[p.slug] ?? <Media project={p} />;

  return (
    <section id={p.slug} aria-label={p.name} className={`scroll-mt-4 py-20 sm:py-28 ${night ? "on-night" : ""}`}>
      {wide ? (
        <div className="container grid gap-y-14">
          <div className="grid items-end gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="grid gap-9">
              {intro}
              {links}
            </div>
            {facts}
          </div>
          {visual}
          {stack}
        </div>
      ) : (
        <div className="container grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] xl:gap-x-20">
          <div className="grid gap-9">
            {intro}
            {facts}
            {links}
          </div>
          <div className="grid gap-4">
            {visual}
            {stack}
          </div>
        </div>
      )}
    </section>
  );
}

function Media({ project: p }: { project: Project }) {
  const m = p.media;
  if (!m) return null;
  return (
    <figure>
      <Link href={p.tabs[0].href} className="block overflow-hidden rounded-lg" aria-label={`${p.action}: ${p.name}`}>
        {m.type === "video" ? (
          <video src={m.src} poster={m.poster} width={m.width} height={m.height} autoPlay muted loop playsInline preload="metadata" aria-label={m.alt} className="h-auto w-full" />
        ) : (
          <Image src={m.src} alt={m.alt} width={m.width} height={m.height} sizes={p.layout === "wide" ? "(min-width: 1280px) 1200px, 94vw" : "(min-width: 1024px) 700px, 94vw"} className="h-auto w-full" />
        )}
      </Link>
      {m.caption && <figcaption className="mt-3 text-[15px] opacity-80">{m.caption}</figcaption>}
    </figure>
  );
}
