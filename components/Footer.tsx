import Link from "next/link";
import { PROJECTS } from "@/lib/projects";
import { SITE } from "@/lib/site";

export function Footer() {
  const out = [
    { label: "GitHub", href: SITE.github },
    { label: "LinkedIn", href: SITE.linkedin },
    { label: "X", href: SITE.x },
  ];
  return (
    <footer className="on-night">
      <div className="container flex flex-col justify-between gap-5 py-10 text-[15px] sm:flex-row sm:items-center">
        <Link href="/" className="font-[640]">
          {SITE.author}
        </Link>
        <nav className="flex flex-wrap gap-x-7 gap-y-3 text-[var(--chalk-2)]" aria-label="Footer">
          {PROJECTS.map((p) => (
            <Link key={p.slug} href={p.tabs[0].href} className="hover:text-white">
              {p.name}
            </Link>
          ))}
          <a href={SITE.resume} target="_blank" rel="noopener" className="hover:text-white">
            Résumé
          </a>
          <a href={`mailto:${SITE.email}`} className="hover:text-white">
            Email
          </a>
          {out.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
