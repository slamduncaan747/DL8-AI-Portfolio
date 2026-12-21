import Link from "next/link";
import type { ReactNode } from "react";
import { Arrow } from "@/components/Mark";
import { demo } from "@/lib/demos";

/** A full-width band under the wall: one finding from a demo that a visitor can try for themselves. */
export function Band({ slug, title, href, link, children }: { slug: string; title: string; href?: string; link: string; children: ReactNode }) {
  const d = demo(slug);
  const id = `${slug}-band`;
  return (
    <section aria-labelledby={id} className={`band ${d.ink === "white" ? "on-white-ink" : "on-black-ink"}`} style={{ background: d.color }}>
      <div className="container pt-[clamp(56px,7vw,112px)]">
        <h2 id={id} className="max-w-[23ch]">
          {title}
        </h2>
      </div>
      {children}
      <div className="container pb-[clamp(56px,7vw,112px)] pt-10">
        <Link href={href ?? `/${slug}`} className={`btn ${d.ink === "white" ? "btn-white" : "btn-primary"}`}>
          {link}
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
