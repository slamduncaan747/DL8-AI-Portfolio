import { SITE } from "@/lib/site";

const LINKS = [
  { label: "Résumé", href: SITE.resume },
  { label: "Email", href: `mailto:${SITE.email}` },
  { label: "GitHub", href: SITE.github },
  { label: "LinkedIn", href: SITE.linkedin },
];

/** The four ways to find out more, the résumé first. */
export function Links({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-3 ${className}`}>
      {LINKS.map((l, i) => (
        <li key={l.label}>
          <a href={l.href} {...(l.href.startsWith("mailto") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className={`btn ${i ? "btn-ghost" : "btn-primary"}`}>
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
