"use client";

import { useCartStore } from "@/stores/cart/use-cart-store";

import { useCart } from "./use-cart";

/** What the UI renders: the store's cart, plus the query's loading and error state. */
export function useCartView() {
  const query = useCart();
  const cart = useCartStore((s) => s.cart);
  return {
    cart,
    isPending: cart === null && query.isPending,
    isError: cart === null && query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
