import type { ProductSummary } from "@shelfwise/shared";

import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { BookCard } from "./BookCard";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

export function BookGrid({
  books,
  className,
  priorityCount = 0,
}: {
  books: ProductSummary[];
  className?: string;
  /** How many leading covers are above the fold (LCP). */
  priorityCount?: number;
}) {
  return (
    <ul className={cn(GRID, className)}>
      {books.map((book, i) => (
        <li key={book.id}>
          <BookCard book={book} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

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
