import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export function SeriesSkeleton() {
  return (
    <div aria-hidden className="grid gap-10">
      <div className="grid gap-3">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-12 w-80" />
      </div>
      <BookGridSkeleton count={5} />
    </div>
  );
}
