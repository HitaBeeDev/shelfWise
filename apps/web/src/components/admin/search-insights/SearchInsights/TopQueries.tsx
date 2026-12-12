"use client";

import type { SearchInsights as Insights } from "@shelfwise/shared";

import { Bar } from "./Bar";
import { QueryLink } from "./QueryLink";
import { count, percent } from "./SearchInsights.constants";

export function TopQueries({ rows }: { rows: Insights["topQueries"] }) {
  const max = Math.max(0, ...rows.map((r) => r.count));
  return (
    <section aria-labelledby="top-queries" className="grid content-start gap-3">
      <h2 id="top-queries" className="font-serif text-xl">
        Top queries
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">No searches in this period.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-line bg-surface">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <caption className="sr-only">
              Most frequent searches with their click-through rate.
            </caption>
            <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Query
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Searches
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  <span title="Searches where the reader opened a result">Click-through</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.query}>
                  <th scope="row" className="max-w-64 px-4 py-2.5 font-normal">
                    <span className="relative block truncate">
                      <QueryLink query={r.query} />
                    </span>
                  </th>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center justify-end gap-3">
                      <Bar value={r.count} max={max} />
                      <span className="w-10 text-right tabular-nums">{count.format(r.count)}</span>
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {percent.format(r.clickThroughRate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
