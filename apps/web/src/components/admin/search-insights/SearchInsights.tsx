"use client";

import type { SearchInsights as Insights } from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId } from "react";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { StatTile } from "../StatTile";

const PERIODS = [7, 30, 90] as const;
/** Above this, readers too often find nothing: worth a look at the catalog or synonyms. */
const ZERO_RESULT_WARNING = 0.1;

const percent = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 1 });
const count = new Intl.NumberFormat("en-GB");

function usePeriod() {
  const router = useRouter();
  const params = useSearchParams();
  const raw = Number(params.get("days"));
  const days = (PERIODS as readonly number[]).includes(raw) ? raw : 30;
  return {
    days,
    setDays: (d: number) =>
      router.replace(
        d === 30 ? routes.admin.searchInsights() : `${routes.admin.searchInsights()}?days=${d}`,
        { scroll: false },
      ),
  };
}

/** Thin bar showing `value` relative to the largest in the list; the number carries the meaning. */
function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span aria-hidden className="block h-2 w-full max-w-40 rounded-r-[4px] bg-surface-sunken">
      <span
        className="block h-full rounded-r-[4px] bg-chart"
        style={{ width: `${max ? (value / max) * 100 : 0}%` }}
      />
    </span>
  );
}

function QueryLink({ query }: { query: string }) {
  return (
    <Link
      href={routes.search(query)}
      target="_blank"
      className="text-ink underline-offset-4 hover:underline"
      title="See these results in the shop (new tab)"
    >
      {query}
      <span className="sr-only"> (opens the shop search in a new tab)</span>
    </Link>
  );
}

function TopQueries({ rows }: { rows: Insights["topQueries"] }) {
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
                    <span className="block truncate">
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

function ZeroResults({ rows }: { rows: Insights["zeroResultQueries"] }) {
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
              <span className="min-w-0 truncate">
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

/** What readers search for, what they click, and what they don't find (from `SearchLog`). */
export function SearchInsights() {
  const { days, setDays } = usePeriod();
  const periodId = useId();
  const insights = useQuery({
    queryKey: adminKeys.searchInsights(days),
    queryFn: ({ signal }) => endpoint("admin.searchInsights", { query: { days }, signal }),
    placeholderData: keepPreviousData,
  });

  const period = (
    <div className="grid max-w-48 gap-1.5">
      <label
        htmlFor={periodId}
        className="text-xs font-semibold tracking-wider text-ink-muted uppercase"
      >
        Period
      </label>
      <Select id={periodId} value={days} onChange={(e) => setDays(Number(e.target.value))}>
        {PERIODS.map((d) => (
          <option key={d} value={d}>
            Last {d} days
          </option>
        ))}
      </Select>
    </div>
  );

  if (insights.isPending) {
    return (
      <div className="grid gap-6">
        {period}
        <SkeletonGroup label="Loading search insights…" className="grid gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <Skeleton className="h-80" />
        </SkeletonGroup>
      </div>
    );
  }
  if (insights.isError) {
    return (
      <div className="grid gap-6">
        {period}
        <ErrorState
          error={insights.error}
          title="Couldn't load search insights"
          onRetry={() => void insights.refetch()}
        />
      </div>
    );
  }

  const data = insights.data;
  if (data.totalSearches === 0) {
    return (
      <div className="grid gap-6">
        {period}
        <EmptyState
          title="No searches yet"
          description={`Nobody searched the shop in the last ${days} days. Insights appear as soon as they do.`}
        />
      </div>
    );
  }

  const zeroHigh = data.zeroResultRate > ZERO_RESULT_WARNING;

  return (
    <div
      className={cn(
        // minmax(0, 1fr): otherwise the column grows to the tables' minimum width and the
        // page scrolls sideways on a phone; the tables scroll in their own box instead.
        "grid grid-cols-[minmax(0,1fr)] gap-8 transition-opacity",
        insights.isPlaceholderData && "opacity-60",
      )}
      aria-busy={insights.isPlaceholderData}
    >
      {period}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Searches" value={count.format(data.totalSearches)} />
        <StatTile
          label="Click-through rate"
          value={percent.format(data.clickThroughRate)}
          detail="Searches where a result was opened"
        />
        <StatTile
          label="No results"
          value={percent.format(data.zeroResultRate)}
          tone={zeroHigh ? "warning" : "default"}
          detail={zeroHigh ? "Above 10%: see the list below" : "Of all searches"}
        />
        <StatTile
          label="Response time (p95)"
          value={`${count.format(Math.round(data.p95LatencyMs))} ms`}
          detail="95% of searches were faster"
        />
      </dl>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TopQueries rows={data.topQueries} />
        <ZeroResults rows={data.zeroResultQueries} />
      </div>
    </div>
  );
}
