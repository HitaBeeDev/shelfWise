"use client";

import { Skeleton } from "@/components/ui/Skeleton";

export function CollectionSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 lg:gap-5">
      <div className="flex items-center justify-between gap-6 border-b border-line pt-3 pb-2.5 lg:pt-4">
        <div className="flex gap-2">
          <Skeleton className="h-10 w-36 rounded-none" />
          <Skeleton className="h-10 w-24 rounded-none" />
        </div>
        <Skeleton className="h-10 w-28 rounded-none" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="grid gap-3">
            <Skeleton className="aspect-[5/6] w-full rounded-none" />
            <Skeleton className="h-4 w-3/4 rounded-none" />
            <Skeleton className="h-3 w-1/2 rounded-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
