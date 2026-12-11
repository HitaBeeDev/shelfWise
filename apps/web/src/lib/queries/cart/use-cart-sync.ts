"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useEffect } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { useCartStore } from "@/stores/cart/use-cart-store";

import { CART_MUTATION_KEY } from "./cart-mutation.constants";
import { useCart } from "./use-cart";

/**
 * Reconciliation, mounted once (Providers): when no cart request is in flight, the store
 * becomes exactly the server's cart. This also undoes failed optimistic changes, because
 * a failure refetches the cart and the next sync writes the truth back.
 */
export function useCartSync() {
  const { data } = useCart();
  const { status } = useUser();
  const inFlight = useIsMutating({ mutationKey: CART_MUTATION_KEY });

  // Restore a guest's stored cart after mount (skipHydration: see cartStore).
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!data || inFlight > 0 || status === "loading") return;
    useCartStore.getState().syncFromServer(data, status === "authenticated" ? "user" : "guest");
  }, [data, inFlight, status]);
}
