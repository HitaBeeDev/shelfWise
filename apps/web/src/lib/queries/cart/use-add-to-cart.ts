"use client";

import { type GiftOptions, MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { AddToCartVariables, CartMutation } from "./cart-mutation.types";
import { copiesLabel } from "./copies-label";

/**
 * Without `again`, a book already in the cart offers "Add another" instead of silently
 * adding a second copy.
 */
export function useAddToCart(addMutation: CartMutation<AddToCartVariables>) {
  const toast = useToast();
  const t = useT();

  const add = (
    product: ProductSummary,
    quantity = 1,
    gift?: GiftOptions | null,
    { again = false }: { again?: boolean } = {},
  ): boolean => {
    const inCart = useCartStore.getState().quantityOf(product.id);
    if (inCart !== undefined) {
      const cap = Math.min(product.stock, MAX_CART_LINE_QUANTITY);
      if (inCart >= cap) {
        toast({
          title: t("cartToast.already"),
          description: t("cartToast.allWeCan", {
            title: product.title,
            copies: copiesLabel(t, inCart),
          }),
        });
        return false;
      }
      if (!again) {
        toast({
          title: t("cartToast.already"),
          description: `${product.title} · ${copiesLabel(t, inCart)}`,
          action: {
            label: t("cartToast.addAnother"),
            onClick: () => void add(product, quantity, gift, { again: true }),
          },
        });
        return false;
      }
    }
    useCartStore.getState().add(product, quantity, gift);
    addMutation.mutate(
      { product, quantity, gift },
      {
        onSuccess: () =>
          toast({
            title:
              inCart !== undefined
                ? t("cartToast.now", { copies: copiesLabel(t, inCart + quantity) })
                : gift
                  ? t("cartToast.addedGift")
                  : t("cartToast.added"),
            description: product.title,
            variant: "success",
          }),
      },
    );
    return true;
  };

  return add;
}
