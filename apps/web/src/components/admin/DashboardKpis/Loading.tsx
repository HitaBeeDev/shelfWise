"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";

import { PERIODS } from "./DashboardKpis.constants";

export function Loading() {
  return (
    <SkeletonGroup label="Loading the dashboard…" className="grid gap-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {PERIODS.map((p) => (
          <Skeleton key={p.key} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80" />
    </SkeletonGroup>
  );
}
