"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { entryFor } from "@/lib/wishlist/entry-for";

import { useHeartMutation } from "./use-heart-mutation";
import { useItemMutations } from "./use-item-mutations";
import { useListMutations } from "./use-list-mutations";
import { useWishlistCache } from "./use-wishlist-cache";

/**
 * One query shared by every heart, so a results page with 24 cards asks once. The heart
 * saves to the main list or takes the book off every list, optimistically with rollback.
 */
export function useWishlist() {
  const cache = useWishlistCache();
  const query = useQuery({
    queryKey: cache.key,
    queryFn: cache.fetch,
    enabled: cache.userId !== null,
    staleTime: 60_000,
  });
  const heart = useHeartMutation(cache);
  const list = useListMutations(cache);
  const item = useItemMutations(cache);

  const lists = query.data?.lists ?? [];
  const has = (productId: string) => entryFor(lists, productId) !== null;
  return {
    signedIn: cache.userId !== null,
    query,
    lists,
    has,
    entryFor: (productId: string) => entryFor(lists, productId),
    toggle: (book: ProductSummary) => heart.mutate({ book, on: !has(book.id) }),
    save: (book: ProductSummary, anyFormat: boolean) => heart.mutate({ book, on: true, anyFormat }),
    unsave: (book: ProductSummary) => heart.mutate({ book, on: false }),
    setAnyFormat: (listId: string, productId: string, anyFormat: boolean) =>
      item.update.mutate({ listId, productId, input: { anyFormat } }),
    createList: (name: string) => list.create.mutateAsync(name),
    /**
     * Each rejects if the API refuses, after the toast, so a control can show its real
     * state.
     */
    renameList: (listId: string, name: string) =>
      list.update.mutateAsync({ listId, input: { name } }),
    shareList: (listId: string, shared: boolean) =>
      list.update.mutateAsync({ listId, input: { shared } }),
    notifyList: (listId: string, notify: boolean) =>
      list.update.mutateAsync({ listId, input: { notify } }),
    deleteList: (listId: string) => list.remove.mutate(listId),
    setNote: (listId: string, productId: string, note: string) =>
      item.update.mutate({ listId, productId, input: { note } }),
    moveItem: (listId: string, productId: string, moveTo: string) =>
      item.update.mutate({ listId, productId, input: { moveTo } }),
    removeItem: (listId: string, productId: string) => item.remove.mutate({ listId, productId }),
  };
}
