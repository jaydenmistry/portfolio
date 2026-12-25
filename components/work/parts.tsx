import type { ReactNode } from 'react';

/** One part of a write-up: the heading beside the text on wide screens, above it on narrow ones. */
export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="container-content reveal grid scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
      <h2 className="m-0 text-balance text-title-3 text-label">{title}</h2>
      <div className="prose">{children}</div>
    </section>
  );
}

/** Keeps words like “key-value”, and the chapter's name, on one line in a heading. */
export function KeepTogether({ children }: { children: string }) {
  return children.split(/(\S+-\S+|Kappa Theta Pi)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** A figure that uses the full column. */
export function Wide({ children }: { children: ReactNode }) {
  return <div className="container-content">{children}</div>;
}

export function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="link" href={href}>
      {children}
    </a>
  );
}

/** A small table of measurements. The first column names the row. */
export function Table({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[21rem] border-collapse text-left text-callout">
        <caption className="pb-3 text-left text-callout text-label-2">{caption}</caption>
        <thead>
          <tr className="border-b border-separator text-label-2">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`whitespace-nowrap py-2 font-medium ${i ? 'pl-3 text-right md:pl-4' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join()} className="border-b border-separator/70 last:border-0">
              {row.map((cell, i) =>
                i ? (
                  <td key={i} className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums text-label md:pl-4">
                    {cell}
                  </td>
                ) : (
                  <th key={i} scope="row" className="whitespace-nowrap py-2.5 font-medium text-label">
                    {cell}
                  </th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
