"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/CartProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";

/** "Add all to cart" for a shared wishlist: the books in stock, one of each. */
export function AddAllToCart({ books, total }: { books: ProductSummary[]; total: number }) {
  const cart = useCartActions();
  const buyable = books.filter((b) => b.stock > 0);
  if (buyable.length === 0) return null;
  return (
    <Button type="button" onClick={() => cart.addMany(buyable)} className="justify-self-start">
      Add {buyable.length === total ? "all" : `${buyable.length} in stock`} to cart ·{" "}
      {formatCents(buyable.reduce((sum, b) => sum + b.priceCents, 0))}
    </Button>
  );
}
