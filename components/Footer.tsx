import Link from "next/link";
import { DEMOS } from "@/lib/demos";
import { SITE } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-white">
      <div className="container flex flex-col gap-x-16 gap-y-6 py-12 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[19px]">
          DL8 AI is the one-person lab of {SITE.author}.{" "}
          <Link href="/about" className="textlink">
            More about me
          </Link>
          <span className="mt-1 block text-[var(--ink-2)]">
            {SITE.looking}{" "}
            <a href={`mailto:${SITE.email}`} className="textlink">
              Email me
            </a>{" "}
            or see my{" "}
            <a href={SITE.resume} target="_blank" rel="noopener noreferrer" className="textlink">
              résumé
            </a>
            .
          </span>
        </p>
        <nav aria-label="Demos" className="flex flex-wrap gap-x-6 gap-y-2 text-[16px]">
          {DEMOS.map((d) => (
            <Link key={d.slug} href={`/${d.slug}`} className="hover:underline hover:underline-offset-4">
              {d.name}
            </Link>
          ))}
          <a href={SITE.github} target="_blank" rel="noopener noreferrer" className="hover:underline hover:underline-offset-4">
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
