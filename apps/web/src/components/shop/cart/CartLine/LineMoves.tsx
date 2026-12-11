"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { lineAction } from "@/components/shop/cart/SavedForLater/line-action";
import { useMoveToWishlist } from "@/components/shop/cart/SavedForLater/use-move-to-wishlist";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/** "Save for later" and "Move to wishlist", each naming its book for screen readers. */
export function LineMoves({
  product,
  small = false,
}: {
  product: ProductSummary;
  small?: boolean;
}) {
  const cart = useCartActions();
  const moveToWishlist = useMoveToWishlist();
  const t = useT();
  const className = cn(lineAction, small && "text-xs");
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      <button type="button" onClick={() => cart.saveForLater(product)} className={className}>
        {t("line.saveForLater")}
        <span className="sr-only"> {product.title}</span>
      </button>
      <button type="button" onClick={() => moveToWishlist(product)} className={className}>
        {t("line.moveToWishlist")}
        <span className="sr-only"> {product.title}</span>
      </button>
    </div>
  );
}
