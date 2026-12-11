import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

import { GRID } from "./BookGrid.constants";

export function BookGridSkeleton({
  count = 10,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <SkeletonGroup label={<T k="common.loadingBooks" />} className={cn(GRID, className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="grid gap-3 p-2">
          <Skeleton className="aspect-[2/3] w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-8 w-full" />
        </div>
      ))}
    </SkeletonGroup>
  );
}
