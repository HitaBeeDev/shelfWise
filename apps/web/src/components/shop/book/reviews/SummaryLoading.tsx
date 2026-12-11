"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { useT } from "@/i18n/client/use-t";

export function SummaryLoading() {
  const t = useT();
  return (
    <SkeletonGroup label={t("reviews.loading")} className="grid gap-2">
      <Skeleton className="h-10 w-24" />
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-3 w-full" />
      ))}
    </SkeletonGroup>
  );
}
