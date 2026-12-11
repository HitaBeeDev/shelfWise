"use client";

import { useContext } from "react";

import type { CartActions } from "@/lib/queries/cart/use-create-cart-actions";

import { CartActionsContext } from "./cart-actions-context";

/** Instant in the UI, then sent to the server in order. */
export function useCartActions(): CartActions {
  const ctx = useContext(CartActionsContext);
  if (!ctx) throw new Error("useCartActions must be used inside <CartProvider>");
  return ctx;
}
