"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { CartMutation } from "./cart-mutation.types";

export function useRemoveSaved(removeMutation: CartMutation<{ productId: string }>) {
  const toast = useToast();
  const t = useT();

  return (product: ProductSummary) => {
    useCartStore.getState().removeSaved(product.id);
    removeMutation.mutate(
      { productId: product.id },
      {
        onSuccess: () => toast({ title: t("cartToast.removedShort"), description: product.title }),
      },
    );
  };
}
