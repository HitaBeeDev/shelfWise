"use client";

import type { WishlistUpdateInput } from "@shelfwise/shared";
import { useMutation } from "@tanstack/react-query";

import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";

import type { useWishlistCache } from "./use-wishlist-cache";

export function useListMutations(cache: ReturnType<typeof useWishlistCache>) {
  const t = useT();
  return {
    create: useMutation({
      mutationFn: (name: string) => endpoint("account.wishlistCreate", { body: { name } }),
      onSuccess: (list) => cache.replace((lists) => [...lists, list]),
      onError: (error) => cache.failed(t("wishToast.createFailed"), error),
      onSettled: cache.onSettled,
    }),
    update: useMutation({
      mutationFn: ({ listId, input }: { listId: string; input: WishlistUpdateInput }) =>
        endpoint("account.wishlistUpdate", { params: { listId }, body: input }),
      onSuccess: (updated) =>
        cache.replace((lists) => lists.map((list) => (list.id === updated.id ? updated : list))),
      onError: (error) => cache.failed(t("wishToast.changeFailed"), error),
      onSettled: cache.onSettled,
    }),
    remove: useMutation({
      mutationFn: (listId: string) => endpoint("account.wishlistDelete", { params: { listId } }),
      onMutate: (listId) => cache.optimistic((lists) => lists.filter((list) => list.id !== listId)),
      onError: (error, _listId, context) =>
        cache.failed(t("wishToast.deleteFailed"), error, context),
      onSettled: cache.onSettled,
    }),
  };
}
