"use client";

import type { WishlistItem } from "@shelfwise/shared";
import { type RefObject, useRef } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { leave } from "@/lib/use-flip/leave";

/** The book fades out first, then leaves the list; a second click while it fades does nothing. */
export function useLeavingRemove(listId: string, containerRef: RefObject<HTMLUListElement | null>) {
  const wishlist = useWishlist();
  const leaving = useRef(new Set<string>());
  return (item: WishlistItem) => {
    if (leaving.current.has(item.productId)) return;
    const el = containerRef.current?.querySelector<HTMLElement>(
      `[data-flip="${CSS.escape(item.productId)}"]`,
    );
    leaving.current.add(item.productId);
    void leave(el).done.then(() => {
      leaving.current.delete(item.productId);
      wishlist.removeItem(listId, item.productId);
    });
  };
}
