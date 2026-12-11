"use client";

import type { SavedCartItem } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { lineAction } from "./line-action";
import { useMoveToWishlist } from "./use-move-to-wishlist";

export function SavedLineActions({ item }: { item: SavedCartItem }) {
  const cart = useCartActions();
  const moveToWishlist = useMoveToWishlist();
  const t = useT();
  const { product } = item;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button
        type="button"
        disabled={!item.available}
        onClick={() => cart.moveToCart(product)}
        className={cn(lineAction, "font-medium text-ink")}
      >
        {t("line.moveToCart")}
        <span className="sr-only"> {product.title}</span>
      </button>
      <button type="button" onClick={() => moveToWishlist(product)} className={lineAction}>
        {t("line.moveToWishlist")}
        <span className="sr-only"> {product.title}</span>
      </button>
      <button
        type="button"
        onClick={() => cart.removeSaved(product)}
        className={cn(lineAction, "hover:text-danger")}
      >
        {t("common.remove")}
        <span className="sr-only"> {product.title}</span>
      </button>
    </div>
  );
}
