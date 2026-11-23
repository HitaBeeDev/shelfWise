"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";

import { useGiftClaims } from "./use-gift-claims";

/**
 * "Add all to cart" for a shared wishlist: the books in stock, one of each, leaving out
 * the ones a buyer already marked as bought (CHECKLIST 25.6; the owner sees no marks).
 */
export function AddAllToCart({
  shareToken,
  items,
}: {
  shareToken: string;
  items: { productId: string; book: ProductSummary }[];
}) {
  const cart = useCartActions();
  const gifts = useGiftClaims(shareToken);
  const open = items.filter((i) => !gifts.claimOf(i.productId));
  const buyable = open.map((i) => i.book).filter((b) => b.stock > 0);
  if (buyable.length === 0) return null;
  const label =
    buyable.length === items.length
      ? "all"
      : buyable.length === open.length
        ? `${buyable.length} not yet bought`
        : `${buyable.length} in stock`;
  return (
    <Button type="button" onClick={() => cart.addMany(buyable)} className="justify-self-start">
      Add {label} to cart · {formatCents(buyable.reduce((sum, b) => sum + b.priceCents, 0))}
    </Button>
  );
}
