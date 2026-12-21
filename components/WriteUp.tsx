import type { ReactNode } from "react";

/** Building blocks for a project write-up page. */
export function Article({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main>
      <article className="container pb-24 pt-12 sm:pt-20">
        <div className="mx-auto max-w-[780px]">
          <h1>{title}</h1>
          <p className="mt-5 text-[clamp(1.125rem,1.7vw,1.375rem)] leading-[1.4] text-[var(--ink-2)]">{subtitle}</p>
          {children}
        </div>
      </article>
    </main>
  );
}

export function Facts({ items }: { items: Array<[string, string]> }) {
  return (
    <dl className="mt-10 grid grid-cols-2 border-y border-[var(--border)] sm:grid-cols-4">
      {items.map(([v, l], i) => (
        <div key={l} className={`border-[var(--border)] py-5 ${i % 2 ? "border-l pl-5" : "pr-5"} sm:border-l sm:pl-5 sm:first:border-l-0 sm:first:pl-0`}>
          <dt className="sr-only">{l}</dt>
          <dd className="figure">
            {v}
          </dd>
          <dd className="mt-2 text-[15.5px] leading-snug text-[var(--ink-2)]">{l}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Sec({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="text-[1.625rem]">{title}</h2>
      <div className="mt-3 flex flex-col gap-4 text-[17px] leading-relaxed text-[var(--gray)] [&_code]:rounded [&_code]:bg-[var(--bg-card)] [&_code]:px-1 [&_code]:font-mono [&_code]:text-[13.5px] [&_code]:text-[var(--black)]">
        {children}
      </div>
    </section>
  );
}

export function Table({ head, rows }: { head: string[]; rows: Array<Array<ReactNode>> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[16px]">
        <thead>
          <tr className="border-b border-[var(--black)]">
            {head.map((h) => (
              <th key={h} className="label py-2 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-[var(--border)] align-top">
              {r.map((c, j) => (
                <td key={j} className={`py-2.5 pr-4 ${j === 0 ? "font-medium sm:whitespace-nowrap text-[var(--black)]" : "text-[var(--gray)]"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
