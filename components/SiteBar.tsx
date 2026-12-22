import Link from "next/link";
import { Mark } from "./Mark";
import { SITE } from "@/lib/site";

const TABS = [
  { id: "projects", label: "Projects", href: "/" },
  { id: "music", label: "Music", href: "/orbit" },
  { id: "about", label: "About", href: "/about" },
] as const;

const tab = "flex items-center px-4 text-[17px] font-[600] min-[760px]:px-5";

/** The bar on the site's own pages: name, a line of text on wide screens, and the tabs. */
export function SiteBar({ active, line }: { active: (typeof TABS)[number]["id"]; line?: string }) {
  return (
    <header className="flex flex-wrap items-stretch bg-white min-[760px]:h-[var(--bar)] min-[760px]:flex-nowrap">
      <Link href="/" className="flex h-[var(--bar)] shrink-0 items-center gap-3 pl-[clamp(16px,1.6vw,28px)] font-display text-[20px] font-[740] tracking-[-0.01em]">
        <Mark />
        {SITE.name}
      </Link>
      {line && <p className="ml-auto hidden items-center pr-6 text-[16.5px] text-[var(--ink-2)] min-[1080px]:flex">{line}</p>}
      <nav aria-label="Main" className={`flex h-12 w-full border-t border-[var(--line)] min-[760px]:h-full min-[760px]:w-auto min-[760px]:border-0 ${line ? "min-[760px]:max-[1079px]:ml-auto" : "min-[760px]:ml-auto"}`}>
        {TABS.map((t) => (
          <Link key={t.id} href={t.href} aria-current={t.id === active ? "page" : undefined} className={`${tab} ${t.id === active ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--shade)]"}`}>
            {t.label}
          </Link>
        ))}
        <a href={SITE.resume} target="_blank" rel="noopener noreferrer" className={`${tab} hover:bg-[var(--shade)]`}>
          Résumé
        </a>
      </nav>
    </header>
  );
}
