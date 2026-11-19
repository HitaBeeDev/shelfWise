import type { CollectionKind } from "@shelfwise/shared";

/** The small label over a curated shelf (CHECKLIST 25.2). */
export const COLLECTION_KIND_LABEL: Record<CollectionKind, string> = {
  STAFF_PICKS: "Chosen by our booksellers",
  SEASONAL: "This season",
  BOOK_CLUB: "Book club",
};

/** The homepage shelf: in-stock books first (staff order kept within each group). */
export function shelfBooks<T extends { book: { stock: number } }>(books: T[], size: number): T[] {
  return [
    ...books.filter((b) => b.book.stock > 0),
    ...books.filter((b) => b.book.stock === 0),
  ].slice(0, size);
}
