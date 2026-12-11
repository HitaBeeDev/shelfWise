"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useMutation } from "@tanstack/react-query";

import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";

import { heartedLists } from "./hearted-lists";
import type { useWishlistCache } from "./use-wishlist-cache";

/** The heart saves to the main list or takes the book off every list. */
export function useHeartMutation(cache: ReturnType<typeof useWishlistCache>) {
  const t = useT();
  return useMutation({
    mutationFn: async ({
      book,
      on,
      anyFormat,
    }: {
      book: ProductSummary;
      on: boolean;
      anyFormat?: boolean;
    }) => {
      if (on) {
        await endpoint("account.wishlistAdd", { body: { productId: book.id, anyFormat } });
      } else await endpoint("account.wishlistRemove", { params: { productId: book.id } });
    },
    onMutate: (heart) =>
      cache.optimistic((lists) => heartedLists(lists, heart, t("wishToast.defaultName"))),
    onError: (error, { on }, context) =>
      cache.failed(t(on ? "wishToast.addFailed" : "wishToast.removeFailed"), error, context),
    onSettled: cache.onSettled,
  });
}
