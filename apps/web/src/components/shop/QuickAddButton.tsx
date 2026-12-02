"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cartStore";

/**
 * One-click add from a book card. Instant: the cart badge updates before the server answers.
 * Already in the cart (CHECKLIST 25.7): it says "In cart", and a click offers "Add another"
 * in a toast instead of adding a second copy (a double click can't either).
 * Right after a click the label turns to "Added" with a drawn check for a moment, and the
 * button ignores further clicks until it settles on "In cart".
 */
const ADDED_MS = 1400;

export function QuickAddButton({ book, className }: { book: ProductSummary; className?: string }) {
  const t = useT();
  const cart = useCartActions();
  const inCart = useCartStore((s) => s.cart?.items.some((i) => i.product.id === book.id) ?? false);
  // Only a click animates the label: on page load the buttons simply appear.
  const [clicked, setClicked] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [justAdded]);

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
        if (justAdded) return;
        setClicked(true);
        if (!inCart) setJustAdded(true);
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
        key={justAdded ? "added" : inCart ? "in" : "add"}
        className={cn(
          "inline-flex items-center gap-1",
          clicked &&
            "transition-[opacity,scale] duration-300 ease-emphasis motion-reduce:transition-none starting:scale-75 starting:opacity-0",
        )}
      >
        {justAdded ? (
          <>
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0">
              <path
                d="M3 8.5l3.2 3L13 4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="square"
                pathLength={1}
                className="transition-[stroke-dashoffset] delay-100 duration-300 ease-page [stroke-dasharray:1] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]"
              />
            </svg>
            {t("book.added")}
          </>
        ) : inCart ? (
          t("book.inCart")
        ) : (
          t("book.addToCart")
        )}
      </span>
    </Button>
  );
}
