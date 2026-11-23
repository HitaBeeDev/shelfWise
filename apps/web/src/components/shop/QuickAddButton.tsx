"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";
import { useCartStore } from "@/stores/cartStore";

/**
 * One-click add from a book card. Instant: the cart badge updates before the server answers.
 * Already in the cart (CHECKLIST 25.7): it says "In cart", and a click offers "Add another"
 * in a toast instead of adding a second copy (a double click can't either).
 */
export function QuickAddButton({ book, className }: { book: ProductSummary; className?: string }) {
  const cart = useCartActions();
  const inCart = useCartStore((s) => s.cart?.items.some((i) => i.product.id === book.id) ?? false);

  if (book.stock === 0) {
    return (
      <Button variant="secondary" size="sm" disabled className={className}>
        Sold out
      </Button>
    );
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => cart.add(book)}
      aria-label={inCart ? `${book.title} is in your cart` : `Add ${book.title} to cart`}
      className={className}
    >
      {inCart ? "In cart ✓" : "Add to cart"}
    </Button>
  );
}
