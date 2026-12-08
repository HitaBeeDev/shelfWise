"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useEffect, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { useCartDrawer } from "@/stores/cartDrawerStore";
import { useCartStore } from "@/stores/cartStore";

const ADDED_MS = 1400;

/**
 * Optimistic. A book already in the cart offers "Add another" instead of silently adding a
 * second copy, so a double click can't either. Labels are stacked in one cell, so the
 * button never changes size.
 */
export function QuickAddButton({
  book,
  className,
  withArrow = false,
  spread = false,
}: {
  book: ProductSummary;
  className?: string;
  withArrow?: boolean;
  spread?: boolean;
}) {
  const t = useT();
  const cart = useCartActions();
  const openCart = useCartDrawer((s) => s.setOpen);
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

  const check = (drawn: boolean) => (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0">
      <path
        d="M3 8.5l3.2 3L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
        pathLength={1}
        className={cn(
          "transition-[stroke-dashoffset] delay-100 duration-300 ease-page [stroke-dasharray:1]",
          drawn ? "[stroke-dashoffset:0] starting:[stroke-dashoffset:1]" : "[stroke-dashoffset:1]",
        )}
      />
    </svg>
  );

  if (withArrow) {
    const stage = justAdded ? 1 : inCart ? 2 : 0;
    const arrow = (
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-3.5 shrink-0 transition-[translate] duration-(--motion-fast) ease-page group-hover/add:translate-x-(--hover-nudge) group-focus-visible/add:translate-x-(--hover-nudge)"
      >
        <path
          d="M2 8h11M9 4l4 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </svg>
    );
    const labels = [
      <>
        {t("book.addToCart")}
        {arrow}
      </>,
      <>
        {check(stage === 1)}
        {t("book.added")}
      </>,
      <>
        {t("book.viewCart")}
        {arrow}
      </>,
    ];
    return (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          if (stage === 1) return;
          if (stage === 2) {
            openCart(true);
            return;
          }
          setClicked(true);
          if (cart.add(book)) setJustAdded(true);
        }}
        aria-haspopup={stage === 2 ? "dialog" : undefined}
        data-stage={["add", "added", "view"][stage]}
        aria-label={
          stage === 2
            ? t("book.viewCartLabel", { title: book.title })
            : stage === 1
              ? t("book.inCartLabel", { title: book.title })
              : t("book.addToCartLabel", { title: book.title })
        }
        className={cn(
          "group/add grid overflow-hidden active:scale-[0.985] active:duration-(--motion-instant)",
          spread && "grid-cols-[minmax(0,1fr)] justify-stretch",
          spread && [
            "relative isolate",
            "before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:bg-lime",
            "before:transition-transform before:duration-(--motion-fast) before:ease-page",
            "hover:before:scale-x-100 hover:before:duration-(--motion-standard)",
            "focus-visible:before:scale-x-100 data-[stage=added]:before:scale-x-100",
          ],
          className,
        )}
      >
        {labels.map((label, i) => (
          <span
            key={i}
            aria-hidden
            className={cn(
              "col-start-1 row-start-1 inline-flex items-center gap-1.5",
              spread && i !== 1 ? "w-full justify-between text-left" : "justify-center",
              clicked && "transition-[opacity,translate] duration-(--motion-standard) ease-page",
              i === stage
                ? "translate-y-0 opacity-100"
                : i < stage
                  ? "invisible -translate-y-2 opacity-0"
                  : "invisible translate-y-2 opacity-0",
            )}
          >
            {label}
          </span>
        ))}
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
        if (cart.add(book)) setJustAdded(true);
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
            {check(true)}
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
