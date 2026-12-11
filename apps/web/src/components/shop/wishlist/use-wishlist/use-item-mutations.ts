"use client";

import type { WishlistItemUpdateInput } from "@shelfwise/shared";
import { useMutation } from "@tanstack/react-query";

import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";

import { updatedItemLists } from "./updated-item-lists";
import type { useWishlistCache } from "./use-wishlist-cache";
import { without } from "./without";

interface ItemUpdate {
  listId: string;
  productId: string;
  input: WishlistItemUpdateInput;
}

export function useItemMutations(cache: ReturnType<typeof useWishlistCache>) {
  const t = useT();
  return {
    update: useMutation({
      mutationFn: ({ listId, productId, input }: ItemUpdate) =>
        endpoint("account.wishlistItemUpdate", { params: { listId, productId }, body: input }),
      onMutate: ({ listId, productId, input }) =>
        cache.optimistic((lists) => updatedItemLists(lists, listId, productId, input)),
      onError: (error, _update, context) => cache.failed(t("wishToast.bookFailed"), error, context),
      onSettled: cache.onSettled,
    }),
    remove: useMutation({
      mutationFn: ({ listId, productId }: { listId: string; productId: string }) =>
        endpoint("account.wishlistItemRemove", { params: { listId, productId } }),
      onMutate: ({ listId, productId }) =>
        cache.optimistic((lists) =>
          lists.map((list) => (list.id === listId ? without(list, productId) : list)),
        ),
      onError: (error, _item, context) =>
        cache.failed(t("wishToast.listRemoveFailed"), error, context),
      onSettled: cache.onSettled,
    }),
  };
}
