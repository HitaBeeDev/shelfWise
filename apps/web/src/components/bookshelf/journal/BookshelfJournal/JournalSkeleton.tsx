"use client";

import { Skeleton } from "@/components/ui/Skeleton";

export function JournalSkeleton() {
  return (
    <div aria-hidden className="grid gap-5 pt-4 lg:gap-6 lg:pt-5">
      <Skeleton className="h-52 w-full rounded-none" />
      <Skeleton className="h-14 w-full rounded-none" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-64 w-full rounded-none" />
        <Skeleton className="h-64 w-full rounded-none" />
      </div>
    </div>
  );
}
