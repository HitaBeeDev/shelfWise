"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { splitAlreadyInCart } from "@/stores/cart/split-already-in-cart";
import { useCartStore } from "@/stores/cart/use-cart-store";

import type { AddToCartVariables, CartMutation } from "./cart-mutation.types";

/**
 * Books already in the cart are left out and named in the toast. The requests share
 * one mutation scope, so they run in order.
 */
export function useAddManyToCart(addMutation: CartMutation<AddToCartVariables>) {
  const toast = useToast();
  const t = useT();

  return (products: readonly ProductSummary[]): Promise<{ added: number; failed: number }> => {
    const { toAdd, already } = splitAlreadyInCart(useCartStore.getState().cart, products);
    const skipped =
      already.length === 0
        ? undefined
        : already.length === 1
          ? t("cartToast.wasAlready", { title: already[0]!.title })
          : t("cartToast.wereAlready", { count: already.length });
    if (toAdd.length === 0) {
      toast({ title: t("cartToast.already"), description: skipped });
      return Promise.resolve({ added: 0, failed: 0 });
    }
    // Settles once every request has answered: how many the API took, how many it
    // refused (each refusal rolls back and has its own toast). Callers may ignore it.
    return new Promise((resolve) => {
      let added = 0;
      let failed = 0;
      const settle = () => {
        if (added + failed === toAdd.length) resolve({ added, failed });
      };
      toAdd.forEach((product, i) => {
        useCartStore.getState().add(product, 1);
        const last = i === toAdd.length - 1;
        addMutation.mutate(
          { product, quantity: 1, gift: undefined },
          {
            onSuccess: () => {
              added += 1;
              if (last && failed === 0) {
                toast({
                  title: t(
                    toAdd.length === 1 ? "cartToast.addedMany.one" : "cartToast.addedMany.other",
                    { count: toAdd.length },
                  ),
                  description: skipped,
                  variant: "success",
                });
              }
              settle();
            },
            onError: () => {
              failed += 1;
              settle();
            },
          },
        );
      });
    });
  };
}
