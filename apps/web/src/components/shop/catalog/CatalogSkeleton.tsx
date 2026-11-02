import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { Skeleton } from "@/components/ui/Skeleton";

/** The catalog's shape while it streams in: sidebar, heading, toolbar, grid. */
export function CatalogSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[15rem_1fr]">
      <div aria-hidden className="hidden gap-3 lg:grid lg:content-start">
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
      <div className="grid content-start gap-6">
        <div aria-hidden className="grid gap-2">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-4 w-24" />
        </div>
        <BookGridSkeleton />
      </div>
    </div>
  );
}
