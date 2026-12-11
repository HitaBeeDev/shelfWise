"use client";

import type { ReactNode } from "react";

import { useCartSync } from "@/lib/queries/cart/use-cart-sync";
import { useCreateCartActions } from "@/lib/queries/cart/use-create-cart-actions";

import { CartActionsContext } from "./cart-actions-context";

export function CartProvider({ children }: { children: ReactNode }) {
  useCartSync();
  const actions = useCreateCartActions();
  return <CartActionsContext value={actions}>{children}</CartActionsContext>;
}
