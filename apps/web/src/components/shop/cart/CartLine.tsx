"use client";

import { type CartItem, MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";
import Link from "next/link";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { useRemoveCartItem, useUpdateCartItem } from "@/lib/queries/cart";
import { FORMAT_LABEL, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const NOTICE: Record<NonNullable<CartItem["notice"]>, (item: CartItem) => string> = {
  OUT_OF_STOCK: () => "Sold out since you added it. It won't be in your order.",
  QUANTITY_REDUCED: (item) => `Only ${item.product.stock} left, so we lowered the quantity.`,
  PRICE_CHANGED: () => "The price changed since you added it.",
};

/** One cart line: cover, title, format, stepper, remove, line total, and any warning. */
export function CartLine({ item, compact = false }: { item: CartItem; compact?: boolean }) {
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const { product } = item;
  const soldOut = item.notice === "OUT_OF_STOCK";
  const max = Math.min(product.stock, MAX_CART_LINE_QUANTITY);

  return (
    <li
      className={cn(
        "grid grid-cols-[4rem_1fr] gap-4 py-4",
        !compact && "sm:grid-cols-[5.5rem_1fr]",
      )}
    >
      <Link href={routes.book(product.slug)} tabIndex={-1} aria-hidden>
        <BookCover
          title={product.title}
          authorNames={product.authorNames}
          coverId={product.coverId}
          imageUrl={product.coverUrl}
          genreSlug={product.genre.slug}
          sizes="96px"
          className={cn(soldOut && "opacity-50 grayscale")}
        />
      </Link>
      <div className="grid min-w-0 content-start gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={routes.book(product.slug)}
              className="line-clamp-2 font-serif leading-snug text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {product.title}
            </Link>
            <p className="truncate text-sm text-ink-muted">{product.authorNames}</p>
            <p className="text-xs text-ink-muted">
              {FORMAT_LABEL[product.format]} · {formatCents(item.unitPriceCents)} each
            </p>
          </div>
          <p className="shrink-0 font-serif font-semibold text-ink tabular-nums">
            {soldOut ? "–" : formatCents(item.lineTotalCents)}
          </p>
        </div>

        {item.notice && (
          <p role="status" className="rounded-xs bg-warning-soft px-2 py-1 text-xs text-warning">
            {NOTICE[item.notice](item)}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {soldOut ? (
            <span />
          ) : (
            <QuantityStepper
              value={item.quantity}
              max={max}
              label={`Quantity of ${product.title}`}
              onChange={(next) =>
                update.mutate({ itemId: item.id, delta: next - item.quantity, max })
              }
            />
          )}
          <button
            type="button"
            onClick={() =>
              remove.mutate({
                itemId: item.id,
                productId: product.id,
                title: product.title,
                quantity: item.quantity,
              })
            }
            className="rounded-xs text-sm text-ink-muted underline-offset-4 hover:text-danger hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Remove<span className="sr-only"> {product.title}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
