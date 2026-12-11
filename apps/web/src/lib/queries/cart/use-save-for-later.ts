"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { CartMutation } from "./cart-mutation.types";

export function useSaveForLater(
  savedMutation: CartMutation<{ productId: string; saved: boolean }>,
) {
  const toast = useToast();
  const t = useT();

  return (product: ProductSummary) => {
    useCartStore.getState().saveForLater(product.id);
    savedMutation.mutate(
      { productId: product.id, saved: true },
      {
        onSuccess: () =>
          toast({
            title: t("cartToast.saved"),
            description: product.title,
            action: {
              label: t("common.undo"),
              onClick: () => {
                useCartStore.getState().restoreSaved(product.id);
                savedMutation.mutate({ productId: product.id, saved: false });
              },
            },
          }),
      },
    );
  };
}
