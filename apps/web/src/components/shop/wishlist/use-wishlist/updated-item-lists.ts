import type { WishlistItemUpdateInput, WishlistList } from "@shelfwise/shared";

import { byNewest } from "./by-newest";
import { without } from "./without";

/** The lists after a note, "any format" or a move to another list. */
export function updatedItemLists(
  lists: WishlistList[],
  listId: string,
  productId: string,
  input: WishlistItemUpdateInput,
) {
  const item = lists
    .find((list) => list.id === listId)
    ?.items.find((i) => i.productId === productId);
  if (!item) return lists;
  const note = input.note === undefined ? item.note : input.note.trim() || null;
  const changed = { ...item, note, anyFormat: input.anyFormat ?? item.anyFormat };
  return lists.map((list) => {
    if (input.moveTo && input.moveTo !== listId) {
      if (list.id === listId) return without(list, productId);
      if (list.id === input.moveTo) {
        const there = list.items.find((i) => i.productId === productId);
        return there ? list : { ...list, items: [changed, ...list.items].sort(byNewest) };
      }
      return list;
    }
    return list.id === listId
      ? { ...list, items: list.items.map((i) => (i.productId === productId ? changed : i)) }
      : list;
  });
}
