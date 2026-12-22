import Link from "next/link";
import { DEMOS } from "@/lib/demos";
import { SITE } from "@/lib/site";

const out = { target: "_blank", rel: "noopener noreferrer" };
const link = "hover:underline hover:underline-offset-4";

export function Footer() {
  return (
    <footer className="bg-white">
      <div className="container grid gap-x-16 gap-y-8 py-14 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="font-display text-[22px] font-[740] tracking-[-0.01em]">{SITE.name}</p>
          <p className="mt-2 max-w-[36ch] text-[var(--ink-2)]">{SITE.looking}</p>
        </div>
        <nav aria-label="Projects">
          <ul className="grid gap-2">
            {DEMOS.map((d) => (
              <li key={d.slug}>
                <Link href={`/${d.slug}`} className={link}>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="grid content-start gap-2">
          <li><Link href="/about" className={link}>About</Link></li>
          <li><a href={SITE.resume} {...out} className={link}>Résumé</a></li>
          <li><a href={`mailto:${SITE.email}`} className={link}>Email</a></li>
          <li><a href={SITE.github} {...out} className={link}>GitHub</a></li>
          <li><a href={SITE.linkedin} {...out} className={link}>LinkedIn</a></li>
        </ul>
      </div>
    </footer>
  );
}
