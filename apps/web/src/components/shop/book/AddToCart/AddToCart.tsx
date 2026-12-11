"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client/use-t";
import { useCartStore } from "@/stores/cart/use-cart-store";

import { GiftOption } from "./GiftOption";
import { InCartNote } from "./InCartNote";
import { useGiftChoice } from "./use-gift-choice";

export interface AddToCartProps {
  product: ProductSummary;
  unavailableLabel?: string;
  actions?: ReactNode;
}

/**
 * No quantity stepper: people rarely buy several copies, and the cart changes the number.
 * A second copy is always an explicit "Add another copy", never an accident.
 */
export function AddToCart({ product, unavailableLabel, actions }: AddToCartProps) {
  const cart = useCartActions();
  const t = useT();
  const { stock } = product;
  const max = Math.min(stock, MAX_CART_LINE_QUANTITY);
  const gift = useGiftChoice();
  const inCart = useCartStore((s) =>
    s.cart?.items.find((i) => i.product.id === product.id),
  )?.quantity;
  const room = max - (inCart ?? 0);

  const add = () => {
    const chosen = gift.take();
    if (chosen !== false) cart.add(product, 1, chosen, { again: true });
  };

  if (stock === 0) {
    return (
      <div className="flex gap-2">
        <Button size="lg" disabled className="min-w-0 flex-1">
          {unavailableLabel ?? t("addToCart.soldOut")}
        </Button>
        {actions}
      </div>
    );
  }

  if (inCart !== undefined && room <= 0) {
    return (
      <div className="grid gap-3">
        <InCartNote copies={inCart}>{t("addToCart.allCopies")}</InCartNote>
        {actions && <div className="flex justify-end gap-2">{actions}</div>}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {inCart !== undefined && <InCartNote copies={inCart} />}
      <div className="flex gap-2">
        <Button size="lg" className="min-w-0 flex-1" onClick={add}>
          {inCart !== undefined
            ? t("addToCart.another")
            : t(gift.isGift ? "addToCart.asGift" : "addToCart.add")}
        </Button>
        {actions}
      </div>
      <GiftOption gift={gift} />
    </div>
  );
}
