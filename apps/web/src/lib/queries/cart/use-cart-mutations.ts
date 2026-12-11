"use client";

import type { GiftOptions } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { AddToCartVariables } from "./cart-mutation.types";
import { serverItemId } from "./server-item-id";
import { useCartMutation } from "./use-cart-mutation";

export function useCartMutations() {
  const queryClient = useQueryClient();
  return {
    add: useCartMutation(
      ({ product, quantity, gift }: AddToCartVariables) =>
        endpoint("cart.addItem", {
          body: { productId: product.id, quantity, ...(gift === undefined ? {} : { gift }) },
        }),
      "cartToast.couldntAdd",
    ),
    update: useCartMutation(
      ({ productId }: { productId: string }) =>
        endpoint("cart.updateItem", {
          params: { itemId: serverItemId(queryClient, productId) },
          body: { quantity: useCartStore.getState().quantityOf(productId) ?? 1 },
        }),
      "cartToast.couldntUpdate",
    ),
    gift: useCartMutation(
      ({ productId, gift }: { productId: string; gift: GiftOptions | null }) =>
        endpoint("cart.updateItem", {
          params: { itemId: serverItemId(queryClient, productId) },
          body: { gift },
        }),
      "cartToast.couldntGift",
    ),
    saved: useCartMutation(
      ({ productId, saved }: { productId: string; saved: boolean }) =>
        endpoint("cart.updateItem", {
          params: { itemId: serverItemId(queryClient, productId) },
          body: { savedForLater: saved },
        }),
      "cartToast.couldntMove",
    ),
    wishlist: useCartMutation(
      ({ productId }: { productId: string }) =>
        endpoint("cart.moveToWishlist", {
          params: { itemId: serverItemId(queryClient, productId) },
        }),
      "cartToast.couldntWishlist",
      // The hearts and Account → Wishlist show it at once.
      () => void queryClient.invalidateQueries({ queryKey: ["wishlist"] }),
    ),
    remove: useCartMutation(
      ({ productId }: { productId: string }) =>
        endpoint("cart.removeItem", { params: { itemId: serverItemId(queryClient, productId) } }),
      "cartToast.couldntRemove",
    ),
  };
}
