import Link from "next/link";
import type { Project } from "@/lib/projects";

/**
 * The strip at the top of every project page: which project this is, its
 * sections as tabs, and outside links. Tabs are links by default; a page that
 * switches views itself (Otto) passes `onTab`.
 */
export function ProjectBar({ project: p, active, onTab }: { project: Project; active: string; onTab?: (id: string) => void }) {
  return (
    <div className="border-b border-[var(--line)] bg-[var(--surface)]">
      <div className="container flex flex-wrap items-center gap-x-8 pt-3 sm:h-14 sm:flex-nowrap sm:pt-0">
        <p className="shrink-0 text-[17px] font-[660]">{p.name}</p>
        <nav aria-label={`${p.name} sections`} className="-mx-3 flex w-full overflow-x-auto sm:mx-0 sm:w-auto">
          {p.tabs.map((t) => {
            const on = t.id === active;
            const cls = `relative flex min-h-12 shrink-0 items-center px-3 text-[15.5px] font-[560] sm:h-14 ${on ? "text-[var(--ink)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`;
            const bar = on && <span className="absolute inset-x-3 bottom-0 h-[3px]" style={{ background: p.accent }} />;
            return onTab ? (
              <button key={t.id} type="button" onClick={() => onTab(t.id)} aria-current={on ? "page" : undefined} className={cls}>
                {t.label}
                {bar}
              </button>
            ) : (
              <Link key={t.id} href={t.href} aria-current={on ? "page" : undefined} className={cls}>
                {t.label}
                {bar}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto hidden shrink-0 items-center gap-6 text-[15.5px] sm:flex">
          {p.links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="textlink text-[var(--ink-2)]">
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
