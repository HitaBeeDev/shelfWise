"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";

/**
 * One-click add from a book card. Instant: the cart badge updates before the server answers.
 * Already in the cart (CHECKLIST 25.7): it says "In cart", and a click offers "Add another"
 * in a toast instead of adding a second copy (a double click can't either).
 */
export function QuickAddButton({ book, className }: { book: ProductSummary; className?: string }) {
  const t = useT();
  const cart = useCartActions();
  const inCart = useCartStore((s) => s.cart?.items.some((i) => i.product.id === book.id) ?? false);
  // Only a click animates the label: on page load the buttons simply appear.
  const [clicked, setClicked] = useState(false);

  if (book.stock === 0) {
    return (
      <Button variant="secondary" size="sm" disabled className={className}>
        {t("book.soldOut")}
      </Button>
    );
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        setClicked(true);
        cart.add(book);
      }}
      aria-label={
        inCart
          ? t("book.inCartLabel", { title: book.title })
          : t("book.addToCartLabel", { title: book.title })
      }
      className={className}
    >
      <span
        key={inCart ? "in" : "add"}
        className={cn(
          "inline-flex items-center gap-1",
          clicked &&
            "transition-[opacity,scale] duration-300 ease-emphasis motion-reduce:transition-none starting:scale-75 starting:opacity-0",
        )}
      >
        {inCart ? t("book.inCart") : t("book.addToCart")}
      </span>
    </Button>
  );
}
