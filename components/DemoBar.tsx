import Link from "next/link";
import { Arrow, Mark } from "./Mark";
import { nextDemo, type Demo } from "@/lib/demos";
import { SITE } from "@/lib/site";

/**
 * The bar on every demo page, in the demo's own color: back to the wall, the
 * demo's pages as tabs, its links, and the next demo along. Tabs are links;
 * a page that switches views itself (Otto) passes `onTab`.
 */
export function DemoBar({ demo: d, active, onTab }: { demo: Demo; active: string; onTab?: (id: string) => void }) {
  const next = nextDemo(d.slug);
  const tab = (on: boolean) =>
    `relative flex h-12 shrink-0 items-center px-3 text-[16px] font-[580] sm:h-full sm:px-3.5 ${on ? "" : "opacity-80 hover:opacity-100"}`;
  const under = <span className="absolute inset-x-3 bottom-0 h-1 bg-current sm:inset-x-3.5" />;
  return (
    <header className={d.ink === "white" ? "on-white-ink" : "on-black-ink"} style={{ background: d.color }}>
      <div className="flex min-h-[var(--bar)] flex-wrap items-stretch sm:h-[var(--bar)] sm:flex-nowrap">
        <Link href="/" aria-label={`${SITE.name}, all projects`} className="flex h-[var(--bar)] items-center pl-[clamp(16px,1.6vw,28px)] pr-4 hover:opacity-80">
          <Mark />
        </Link>
        <p className="flex h-[var(--bar)] items-center pr-5 font-display text-[21px] font-[760] tracking-[-0.01em] [font-stretch:120%]">{d.name}</p>
        {d.tabs.length > 1 && (
          <nav aria-label={`${d.name} pages`} className="order-last flex w-full overflow-x-auto px-1 sm:order-none sm:w-auto sm:px-0">
            {d.tabs.map((t) => {
              const on = t.id === active;
              return onTab ? (
                <button key={t.id} type="button" onClick={() => onTab(t.id)} aria-current={on ? "page" : undefined} className={tab(on)}>
                  {t.label}
                  {on && under}
                </button>
              ) : (
                <Link key={t.id} href={t.href} aria-current={on ? "page" : undefined} className={tab(on)}>
                  {t.label}
                  {on && under}
                </Link>
              );
            })}
          </nav>
        )}
        <div className="ml-auto flex items-stretch">
          <div className="hidden items-center gap-6 pr-6 text-[16px] lg:flex">
            {d.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="textlink">
                {l.label}
              </a>
            ))}
          </div>
          <Link
            href={`/${next.slug}`}
            className="flex items-center gap-2.5 px-4 text-[16px] font-[620] sm:px-5"
            style={{ background: next.color, color: next.ink === "white" ? "#fff" : "#121212" }}
          >
            <span className="sr-only">Next project: </span>
            <span className="max-[430px]:sr-only">{next.name}</span>
            <Arrow size={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
