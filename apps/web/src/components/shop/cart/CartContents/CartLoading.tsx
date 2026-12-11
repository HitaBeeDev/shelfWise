"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { useT } from "@/i18n/client/use-t";

export function CartLoading() {
  const t = useT();
  return (
    <SkeletonGroup label={t("cartPage.loading")} className="grid gap-4 py-4">
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[4rem_1fr] gap-4">
          <Skeleton className="aspect-[2/3]" />
          <div className="grid content-start gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      ))}
    </SkeletonGroup>
  );
}
