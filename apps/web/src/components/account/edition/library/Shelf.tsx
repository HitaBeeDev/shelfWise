"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import type { ShelfBook } from "../data/shelf-book.types";
import { ShelfItem } from "./ShelfItem";

/**
 * Scrolls sideways when narrow, so no cover is cut or squeezed. Touch screens always show
 * the words that hover reveals.
 */
export function Shelf({ books, arrived }: { books: ShelfBook[]; arrived: Set<string> }) {
  const t = useT();
  return (
    <ul
      aria-label={t("edition.library.shelfLabel")}
      className={cn(
        "-mx-6 flex snap-x items-end gap-4 overflow-x-auto px-6 pt-2 pb-1 sm:-mx-8 sm:px-8 @lg:gap-5",
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      )}
    >
      {books.map((b) => (
        <ShelfItem key={b.key} book={b} count={books.length} isNew={!arrived.has(b.key)} />
      ))}
    </ul>
  );
}
