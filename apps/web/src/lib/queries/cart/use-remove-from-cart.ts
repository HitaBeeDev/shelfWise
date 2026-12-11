"use client";

import type { GiftOptions, ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { AddToCartVariables, CartMutation } from "./cart-mutation.types";

export function useRemoveFromCart(
  removeMutation: CartMutation<{ productId: string }>,
  addMutation: CartMutation<AddToCartVariables>,
) {
  const toast = useToast();
  const t = useT();

  return (product: ProductSummary, quantity: number, gift: GiftOptions | null = null) => {
    useCartStore.getState().remove(product.id);
    removeMutation.mutate(
      { productId: product.id },
      {
        onSuccess: () =>
          toast({
            title: t("cartToast.removed"),
            description: product.title,
            action: {
              label: t("common.undo"),
              onClick: () => {
                // Undo brings the gift options back too.
                useCartStore.getState().add(product, quantity, gift);
                addMutation.mutate({ product, quantity, gift });
              },
            },
          }),
      },
    );
  };
}
