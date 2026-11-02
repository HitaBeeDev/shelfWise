"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useCartActions } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";

/** One-click add from a book card. Instant: the cart badge updates before the server answers. */
export function QuickAddButton({ book, className }: { book: ProductSummary; className?: string }) {
  const cart = useCartActions();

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
      aria-label={`Add ${book.title} to cart`}
      className={className}
    >
      Add to cart
    </Button>
  );
}
