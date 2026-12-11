"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { CartMutation } from "./cart-mutation.types";

/** Signed-in only (the caller sends guests to sign in): from the cart or saved list. */
export function useMoveToWishlist(wishlistMutation: CartMutation<{ productId: string }>) {
  const toast = useToast();
  const t = useT();

  return (product: ProductSummary) => {
    useCartStore.getState().remove(product.id);
    useCartStore.getState().removeSaved(product.id);
    wishlistMutation.mutate(
      { productId: product.id },
      {
        onSuccess: () =>
          toast({
            title: t("cartToast.movedWishlist"),
            description: product.title,
            variant: "success",
          }),
      },
    );
  };
}
