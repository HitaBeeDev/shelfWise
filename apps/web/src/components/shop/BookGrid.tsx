import type { ProductSummary } from "@shelfwise/shared";
import type { CSSProperties } from "react";

import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { bookGrid } from "@/lib/book-grid";
import { cn } from "@/lib/utils";

import { BookCard } from "./BookCard";
import { tonesForBooks } from "./home/gallery-tones";

const GRID = bookGrid();

export function BookGrid({
  books,
  className,
  priorityCount = 0,
  variant = "plain",
}: {
  books: ProductSummary[];
  className?: string;
  /** "editorial": the catalog's tiles. */
  variant?: "plain" | "editorial";
  /** How many leading covers are above the fold (LCP). */
  priorityCount?: number;
}) {
  // Editorial tiles: no two neighbours on the same or a near-identical field.
  const tones = variant === "editorial" ? tonesForBooks(books.map((b) => b.id)) : [];
  return (
    <ul className={cn(GRID, className)}>
      {books.map((book, i) => (
        <li key={book.id} style={{ "--n": Math.min(i, 9) } as CSSProperties}>
          <BookCard book={book} priority={i < priorityCount} variant={variant} tone={tones[i]} />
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
