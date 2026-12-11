"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { useT } from "@/i18n/client/use-t";

export function ReviewsLoading() {
  const t = useT();
  return (
    <SkeletonGroup label={t("reviews.loading")} className="grid gap-6">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="grid gap-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </SkeletonGroup>
  );
}
