"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { useCartStore } from "@/stores/cart/use-cart-store";

const ADDED_MS = 1400;

/** Optimistic. "Added" shows for a moment, then the button says what's in the cart. */
export function useQuickAdd(book: ProductSummary) {
  const cart = useCartActions();
  const inCart = useCartStore((s) => s.cart?.items.some((i) => i.product.id === book.id) ?? false);
  // Only a click animates the label: on page load the buttons simply appear.
  const [clicked, setClicked] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [justAdded]);

  return {
    inCart,
    clicked,
    justAdded,
    add: () => {
      setClicked(true);
      if (cart.add(book)) setJustAdded(true);
    },
  };
}
