import type { ProductSummary } from "@shelfwise/shared";
import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { BookCard } from "../BookCard/BookCard";
import { tonesForBooks } from "../home/gallery-tones/tones-for-books";
import { GRID } from "./BookGrid.constants";

export function BookGrid({
  books,
  className,
  priorityCount = 0,
  variant = "plain",
}: {
  books: ProductSummary[];
  className?: string;
  variant?: "plain" | "editorial";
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
