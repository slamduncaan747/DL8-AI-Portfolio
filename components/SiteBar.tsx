import Link from "next/link";
import type { ReactNode } from "react";
import { Mark } from "./Mark";
import { SITE } from "@/lib/site";

const TABS = [
  { id: "demos", label: "Demos", href: "/" },
  { id: "music", label: "Music", href: "/orbit" },
  { id: "about", label: "About", href: "/about" },
] as const;

/** The bar on the lab's own pages: the mark, a line of text on wide screens, and the tabs. */
export function SiteBar({ active, children }: { active: (typeof TABS)[number]["id"]; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-stretch justify-between bg-white min-[760px]:h-[var(--bar)] min-[760px]:flex-nowrap">
      <Link href="/" aria-label={`${SITE.name}, home`} className="flex h-[var(--bar)] shrink-0 items-center gap-2.5 pl-[clamp(16px,1.6vw,28px)] font-display text-[21px] font-[760] tracking-[-0.01em] [font-stretch:120%]">
        <Mark />
        {SITE.name}
      </Link>
      {children && <div className="order-last flex w-full items-center px-4 pb-3.5 text-[var(--ink-2)] min-[760px]:order-none min-[760px]:ml-auto min-[760px]:w-auto min-[760px]:px-8 min-[760px]:pb-0">{children}</div>}
      <nav aria-label="Main" className="flex h-[var(--bar)]">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={t.id === active ? "page" : undefined}
            className={`flex items-center px-3 text-[17px] font-[600] sm:px-6 ${t.id === active ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--shade)]"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
