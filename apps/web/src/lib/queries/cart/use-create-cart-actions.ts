"use client";

import type { GiftOptions } from "@shelfwise/shared";

import { useCartStore } from "@/stores/cart/use-cart-store";

import { useAddManyToCart } from "./use-add-many-to-cart";
import { useAddToCart } from "./use-add-to-cart";
import { useCartMutations } from "./use-cart-mutations";
import { useMoveToCart } from "./use-move-to-cart";
import { useMoveToWishlist } from "./use-move-to-wishlist";
import { useRemoveFromCart } from "./use-remove-from-cart";
import { useRemoveSaved } from "./use-remove-saved";
import { useSaveForLater } from "./use-save-for-later";

export type CartActions = ReturnType<typeof useCreateCartActions>;

/**
 * Requests read the store when they run, so a burst of clicks sends the final quantity.
 * Created once in <CartProvider>, not per component: TanStack skips `mutate()` callbacks of
 * unmounted components, so a removed line's Undo toast would vanish.
 */
export function useCreateCartActions() {
  const mutations = useCartMutations();
  return {
    add: useAddToCart(mutations.add),
    addMany: useAddManyToCart(mutations.add),
    setGift: (productId: string, gift: GiftOptions | null) => {
      useCartStore.getState().setGift(productId, gift);
      mutations.gift.mutate({ productId, gift });
    },
    changeQuantity: (productId: string, delta: number) => {
      useCartStore.getState().changeQuantity(productId, delta);
      mutations.update.mutate({ productId });
    },
    remove: useRemoveFromCart(mutations.remove, mutations.add),
    saveForLater: useSaveForLater(mutations.saved),
    moveToCart: useMoveToCart(mutations.saved),
    moveToWishlist: useMoveToWishlist(mutations.wishlist),
    removeSaved: useRemoveSaved(mutations.remove),
    isAdding: mutations.add.isPending,
  };
}
