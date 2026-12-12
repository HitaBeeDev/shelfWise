"use client";

import type { SearchInsights as Insights } from "@shelfwise/shared";

import { QueryLink } from "./QueryLink";
import { count } from "./SearchInsights.constants";

export function ZeroResults({ rows }: { rows: Insights["zeroResultQueries"] }) {
  return (
    <section
      aria-labelledby="zero-results"
      className="grid grid-cols-[minmax(0,1fr)] content-start gap-3"
    >
      <div className="grid gap-1">
        <h2 id="zero-results" className="font-serif text-xl">
          Searches with no results
        </h2>
        <p className="text-sm text-ink-muted">
          What readers wanted and didn’t find: books to stock, or words search should understand.
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-muted">
          Every search found something in this period.
        </p>
      ) : (
        <ol className="divide-y divide-line rounded-md border border-line bg-surface text-sm">
          {rows.map((r) => (
            <li key={r.query} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="relative min-w-0 truncate">
                <QueryLink query={r.query} />
              </span>
              <span className="shrink-0 text-ink-muted tabular-nums">
                {count.format(r.count)} {r.count === 1 ? "time" : "times"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
