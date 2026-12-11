"use client";

import type { WishlistList } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart/use-cart-store";

import { inStock } from "../collection/in-stock";
import { addAllLabel } from "./add-all-label";
import { useAddAllRun } from "./use-add-all-run";

/**
 * Skips books already in the cart: it never silently adds a second copy. Reports what
 * really happened, including books the cart refused.
 */
export function AddAll({ list }: { list: WishlistList }) {
  const t = useT();
  const cartNow = useCartStore((s) => s.cart);
  const { stage, pressed, run } = useAddAllRun();

  const available = inStock(list);
  if (available.length === 0) return null;
  const inCart = new Set(cartNow?.items.map((i) => i.product.id));
  const eligible = available.filter((b) => !inCart.has(b.id));
  const total = formatCents(eligible.reduce((sum, b) => sum + b.priceCents, 0));
  const counts = {
    eligible: eligible.length,
    available: available.length,
    listed: list.items.length,
    total,
  };
  const label = addAllLabel(stage, counts, t);
  const allIn = stage.kind === "idle" && eligible.length === 0;
  const settled = stage.kind === "done" || allIn;

  return (
    <button
      type="button"
      onClick={() => void run(eligible)}
      disabled={stage.kind === "adding" || allIn}
      aria-live="polite"
      className={cn(
        "inline-flex h-10 basis-full items-center justify-center gap-2 overflow-hidden border border-ink px-4 text-xs font-medium tracking-[0.04em] text-ink uppercase sm:min-w-56 sm:basis-auto",
        "transition-[background-color,color,border-color] duration-200 ease-page",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink hover:enabled:bg-ink hover:enabled:text-paper",
        "disabled:cursor-default",
        allIn && "border-ink/30 text-ink-muted",
      )}
    >
      <span
        key={label}
        data-wl-label={pressed ? "" : undefined}
        className="inline-flex items-center gap-2"
      >
        {settled && (
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
            <path
              d="M3 8.5l3.2 3L13 4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="square"
            />
          </svg>
        )}
        {label}
      </span>
    </button>
  );
}
