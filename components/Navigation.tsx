"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

export function Navigation() {
  const home = usePathname() === "/";
  const link = `rounded-sm py-2 text-[15.5px] font-[560] underline-offset-[6px] hover:underline ${home ? "text-white" : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`;
  return (
    <header className={home ? "on-cobalt" : "sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]"}>
      <nav aria-label="Main" className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[17px] font-[680]" aria-label={`${SITE.author}, home`}>
          <Mark home={home} />
          <span className="hidden min-[480px]:inline">{SITE.author}</span>
        </Link>
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href="/#work" className={link}>
            Work
          </Link>
          <Link href="/#about" className={link}>
            About
          </Link>
          <a href={SITE.resume} target="_blank" rel="noopener" className={link}>
            Résumé
          </a>
          <Link href="/#contact" className={link}>
            Contact
          </Link>
        </div>
      </nav>
    </header>
  );
}

/** Two offset squares: the DL8 mark. */
function Mark({ home }: { home: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <rect x="1.5" y="1.5" width="15" height="15" rx="3" fill="none" stroke={home ? "#fff" : "var(--cobalt)"} strokeWidth="2.4" />
      <rect x="9.5" y="9.5" width="15" height="15" rx="3" fill="none" stroke="var(--orange)" strokeWidth="2.4" />
    </svg>
  );
}
