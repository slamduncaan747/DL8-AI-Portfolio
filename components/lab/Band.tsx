import Link from "next/link";
import type { ReactNode } from "react";
import { Arrow } from "@/components/Mark";
import { demo } from "@/lib/demos";

/** A full-width section about one project: what it does, a result to try, and links to the demo, the write-up and the code. */
export function Band({ slug, title, intro, children }: { slug: string; title: string; intro: string; children: ReactNode }) {
  const d = demo(slug);
  const id = `${slug}-band`;
  const how = d.tabs.find((t) => t.label === "How it works") ?? d.links.find((l) => l.label === "How it works");
  const code = d.links.find((l) => l.label === "Code");
  return (
    <section aria-labelledby={id} className={`band ${d.ink === "white" ? "on-white-ink" : "on-black-ink"}`} style={{ background: d.color }}>
      <div className="container grid gap-x-16 gap-y-5 pt-[clamp(56px,6vw,96px)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
        <div>
          <p className="text-[17px] font-[640]">{d.name}</p>
          <h2 id={id} className="mt-3 max-w-[22ch]">
            {title}
          </h2>
        </div>
        <div>
          <p className="max-w-[52ch] text-[18px] leading-[1.5]">{intro}</p>
          <p className="mt-3 text-[15.5px] opacity-80">{d.tech}</p>
        </div>
      </div>
      {children}
      <div className="container flex flex-wrap items-center gap-x-8 gap-y-4 pb-[clamp(56px,6vw,96px)] pt-10">
        <Link href={`/${slug}`} className={`btn ${d.ink === "white" ? "btn-white" : "btn-primary"}`}>
          {d.action}
          <Arrow />
        </Link>
        {how && (
          <a href={how.href} className="textlink text-[17px]">
            How it works
          </a>
        )}
        {code && (
          <a href={code.href} target="_blank" rel="noopener noreferrer" className="textlink text-[17px]">
            Code
          </a>
        )}
      </div>
    </section>
  );
}
