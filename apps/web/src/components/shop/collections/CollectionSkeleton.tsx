import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export function CollectionSkeleton() {
  return (
    <>
      <div aria-hidden className="grid max-w-2xl gap-3">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-5 w-full" />
      </div>
      <BookGridSkeleton count={5} />
    </>
  );
}
