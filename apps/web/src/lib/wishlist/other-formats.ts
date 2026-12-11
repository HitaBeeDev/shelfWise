import type { WishlistItem } from "@shelfwise/shared";

/** "Any format · Paperback 10,00 € · Hardcover 20,00 €"-style list of the other formats. */
export function otherFormats(item: Pick<WishlistItem, "book" | "formats">) {
  return item.formats.filter((f) => f.id !== item.book.id);
}
