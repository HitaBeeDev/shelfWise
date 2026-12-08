"use client";

import { createContext, type ReactNode, useContext } from "react";

import { type CartActions, useCartSync, useCreateCartActions } from "@/lib/queries/cart";

const CartActionsContext = createContext<CartActions | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  useCartSync();
  const actions = useCreateCartActions();
  return <CartActionsContext value={actions}>{children}</CartActionsContext>;
}

/** Instant in the UI, then sent to the server in order. */
export function useCartActions(): CartActions {
  const ctx = useContext(CartActionsContext);
  if (!ctx) throw new Error("useCartActions must be used inside <CartProvider>");
  return ctx;
}
