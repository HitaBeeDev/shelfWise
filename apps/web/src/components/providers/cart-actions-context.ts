"use client";

import { createContext } from "react";

import type { CartActions } from "@/lib/queries/cart/use-create-cart-actions";

export const CartActionsContext = createContext<CartActions | null>(null);
