import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export function SearchResultsSkeleton() {
  return (
    <div className="grid gap-8">
      <div aria-hidden className="flex flex-wrap gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-full" />
      </div>
      <BookGridSkeleton />
    </div>
  );
}
