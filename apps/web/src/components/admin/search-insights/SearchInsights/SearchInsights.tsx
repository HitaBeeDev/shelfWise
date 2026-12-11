"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { cn } from "@/lib/utils";

import { InsightsLoading } from "./InsightsLoading";
import { InsightStats } from "./InsightStats";
import { PeriodSelect } from "./PeriodSelect";
import { TopQueries } from "./TopQueries";
import { usePeriod } from "./use-period";
import { ZeroResults } from "./ZeroResults";

export function SearchInsights() {
  const { days, setDays } = usePeriod();
  const insights = useQuery({
    queryKey: adminKeys.searchInsights(days),
    queryFn: ({ signal }) => endpoint("admin.searchInsights", { query: { days }, signal }),
    placeholderData: keepPreviousData,
  });
  const period = <PeriodSelect days={days} onChange={setDays} />;

  if (insights.isPending || insights.isError || insights.data.totalSearches === 0) {
    return (
      <div className="grid gap-6">
        {period}
        {insights.isPending ? (
          <InsightsLoading />
        ) : insights.isError ? (
          <ErrorState
            error={insights.error}
            title="Couldn't load search insights"
            onRetry={() => void insights.refetch()}
          />
        ) : (
          <EmptyState
            title="No searches yet"
            description={`Nobody searched the shop in the last ${days} days. Insights appear as soon as they do.`}
          />
        )}
      </div>
    );
  }

  const data = insights.data;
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
      <InsightStats data={data} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TopQueries rows={data.topQueries} />
        <ZeroResults rows={data.zeroResultQueries} />
      </div>
    </div>
  );
}
