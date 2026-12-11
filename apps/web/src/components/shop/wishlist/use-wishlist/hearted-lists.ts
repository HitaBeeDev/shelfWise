import type { ProductSummary, WishlistList } from "@shelfwise/shared";

import { without } from "./without";
import { withoutCovering } from "./without-covering";

interface Heart {
  book: ProductSummary;
  on: boolean;
  anyFormat?: boolean;
}

/** The lists as they'll be once the heart's change lands. */
export function heartedLists(
  lists: WishlistList[],
  { book, on, anyFormat }: Heart,
  defaultName: string,
) {
  if (!on) return lists.map((list) => withoutCovering(list, book.id));
  // The formats arrive with the refetch; until then the entry shows this edition.
  const item = {
    productId: book.id,
    addedAt: new Date().toISOString(),
    note: null,
    anyFormat: anyFormat ?? false,
    book,
    formats: [],
  };
  if (!lists.some((list) => list.isDefault)) {
    // The API makes the main list on first use; a stand-in until it answers.
    return [
      {
        id: "pending",
        name: defaultName,
        isDefault: true,
        shareToken: null,
        notify: false,
        items: [item],
      },
      ...lists,
    ];
  }
  return lists.map((list) =>
    list.isDefault ? { ...list, items: [item, ...without(list, book.id).items] } : list,
  );
}
