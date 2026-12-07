"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client";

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
  const t = useT();
  const open = items.filter((i) => !gifts.claimOf(i.productId));
  const buyable = open.map((i) => i.book).filter((b) => b.stock > 0);
  if (buyable.length === 0) return null;
  const label =
    buyable.length === items.length
      ? "wishlist.addAll.all"
      : buyable.length === open.length
        ? "wishlist.addAll.notBought"
        : "wishlist.addAll.inStock";
  return (
    <Button type="button" onClick={() => void cart.addMany(buyable)} className="justify-self-start">
      {t(label, {
        count: buyable.length,
        total: formatCents(buyable.reduce((sum, b) => sum + b.priceCents, 0)),
      })}
    </Button>
  );
}
