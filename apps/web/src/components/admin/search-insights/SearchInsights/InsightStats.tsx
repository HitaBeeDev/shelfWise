"use client";

import type { EndpointResponse } from "@shelfwise/shared";

import { StatTile } from "../../StatTile";
import { count, percent } from "./SearchInsights.constants";

/** Above this, readers too often find nothing: worth a look at the catalog or synonyms. */
const ZERO_RESULT_WARNING = 0.1;

export function InsightStats({ data }: { data: EndpointResponse<"admin.searchInsights"> }) {
  const zeroHigh = data.zeroResultRate > ZERO_RESULT_WARNING;
  return (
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
  );
}
