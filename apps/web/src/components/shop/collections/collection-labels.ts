import type { CollectionKind } from "@shelfwise/shared";

export const COLLECTION_KIND_LABEL: Record<CollectionKind, string> = {
  STAFF_PICKS: "Chosen by our booksellers",
  SEASONAL: "This season",
  BOOK_CLUB: "Book club",
};

export function shelfBooks<T extends { book: { stock: number } }>(books: T[], size: number): T[] {
  return [
    ...books.filter((b) => b.book.stock > 0),
    ...books.filter((b) => b.book.stock === 0),
  ].slice(0, size);
}
