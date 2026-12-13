import type { Cart, GiftOptions } from "@shelfwise/shared";
import { normalizeGiftMessage } from "@shelfwise/shared";

import type { Prisma } from "../../generated/prisma/client.js";
import { summarySelect } from "../products/product-summary.js";

/** A guest token is null until there's a valid cookie. */
export type CartOwner =
  { kind: "user"; userId: string; demo?: boolean } | { kind: "guest"; token: string | null };

export const cartSelect = {
  id: true,
  updatedAt: true,
  items: {
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      quantity: true,
      seenPriceCents: true,
      quantityReduced: true,
      isGift: true,
      giftMessage: true,
      savedAt: true,
      product: { select: { ...summarySelect, isActive: true } },
    },
  },
} satisfies Prisma.CartSelect;

export type CartRow = Prisma.CartGetPayload<{ select: typeof cartSelect }>;

export interface CartResult {
  cart: Cart;
  /** Set when a new guest cart was created: the controller sends it as the cookie. */
  issuedToken: string | null;
}

export interface ResolvedCart {
  cart: CartRow;
  /** Set when a new guest cart was created: the controller sends it as the cookie. */
  issuedToken: string | null;
}

export function giftColumns(gift: GiftOptions | null): {
  isGift: boolean;
  giftMessage: string | null;
} {
  return gift
    ? { isGift: true, giftMessage: normalizeGiftMessage(gift.message) }
    : { isGift: false, giftMessage: null };
}

export function giftOf(row: { isGift: boolean; giftMessage: string | null }): GiftOptions | null {
  return row.isGift ? { message: row.giftMessage } : null;
}
