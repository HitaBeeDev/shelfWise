"use client";

import { type CartItem } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import type { TFunction } from "@/i18n/messages/messages.types";

/** Shown until the reader changes the line. */
export const NOTICE: Record<
  NonNullable<CartItem["notice"]>,
  (item: CartItem, t: TFunction) => string
> = {
  OUT_OF_STOCK: (_, t) => t("line.notice.OUT_OF_STOCK"),
  QUANTITY_REDUCED: (item, t) =>
    t("line.notice.QUANTITY_REDUCED", { stock: item.product.stock, quantity: item.quantity }),
  PRICE_CHANGED: (item, t) =>
    item.previousUnitPriceCents === null
      ? t("line.notice.PRICE_CHANGED")
      : t("line.notice.PRICE_CHANGED_FROM", {
          was: formatCents(item.previousUnitPriceCents),
          now: formatCents(item.unitPriceCents),
        }),
};

export const NOTICE_TONE: Record<NonNullable<CartItem["notice"]>, string> = {
  OUT_OF_STOCK: "bg-danger-soft text-danger",
  QUANTITY_REDUCED: "bg-warning-soft text-warning",
  PRICE_CHANGED: "bg-warning-soft text-warning",
};
