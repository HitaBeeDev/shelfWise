"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { CartMutation } from "./cart-mutation.types";

export function useMoveToCart(savedMutation: CartMutation<{ productId: string; saved: boolean }>) {
  const toast = useToast();
  const t = useT();

  return (product: ProductSummary) => {
    useCartStore.getState().restoreSaved(product.id);
    savedMutation.mutate(
      { productId: product.id, saved: false },
      {
        onSuccess: () =>
          toast({ title: t("cartToast.moved"), description: product.title, variant: "success" }),
      },
    );
  };
}
