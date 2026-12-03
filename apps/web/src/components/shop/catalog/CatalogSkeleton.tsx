import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { Skeleton } from "@/components/ui/Skeleton";

/** The catalog's shape while it streams in: sidebar, heading, toolbar, grid. */
export function CatalogSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-shell gap-x-8 gap-y-6 px-6 pt-6 pb-12 md:px-12 lg:grid-cols-[14.5rem_minmax(0,1fr)] xl:px-16">
      <div aria-hidden className="hidden gap-3 lg:grid lg:content-start">
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
      <div className="grid content-start gap-6">
        <div aria-hidden className="grid gap-2">
          <Skeleton className="h-3 w-24 rounded-none" />
          <Skeleton className="h-14 w-72 rounded-none" />
          <Skeleton className="h-9 w-full rounded-none" />
        </div>
        <BookGridSkeleton />
      </div>
    </div>
  );
}
