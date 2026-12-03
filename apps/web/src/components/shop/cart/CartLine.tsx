"use client";

import { type CartItem, MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";
import { useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { BookCover } from "@/components/shop/BookCover";
import { CartLineGift } from "@/components/shop/cart/CartLineGift";
import { lineAction, useMoveToWishlist } from "@/components/shop/cart/SavedForLater";
import { formatCents } from "@/components/shop/PriceTag";
import { QuantityStepper } from "@/components/shop/QuantityStepper";
import { Link, useT } from "@/i18n/client";
import type { TFunction } from "@/i18n/messages";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** What changed since the book was added. Shown until the reader changes the line. */
const NOTICE: Record<NonNullable<CartItem["notice"]>, (item: CartItem, t: TFunction) => string> = {
  OUT_OF_STOCK: (_, t) => t("line.notice.OUT_OF_STOCK"),
  QUANTITY_REDUCED: (item, t) =>
    t("line.notice.QUANTITY_REDUCED", { stock: item.product.stock, quantity: item.quantity }),
  PRICE_CHANGED: (item, t) =>
    item.previousUnitPriceCents === null
      ? t("line.notice.PRICE_CHANGED")
      : t("line.notice.PRICE_CHANGED_FROM", {
          was: formatCents(item.previousUnitPriceCents),
          now: formatCents(item.unitPriceCents),
        }),
};

const NOTICE_TONE: Record<NonNullable<CartItem["notice"]>, string> = {
  OUT_OF_STOCK: "bg-danger-soft text-danger",
  QUANTITY_REDUCED: "bg-warning-soft text-warning",
  PRICE_CHANGED: "bg-warning-soft text-warning",
};

/**
 * One cart line: cover, title, format, stepper, remove, line total, any warning, and
 * "Save for later" / "Move to wishlist" (CHECKLIST 25.7).
 */
export function CartLine({
  item,
  compact = false,
  id,
}: {
  item: CartItem;
  compact?: boolean;
  /** For the summary's "Remove the sold-out book" link, which scrolls here and focuses it. */
  id?: string;
}) {
  const cart = useCartActions();
  const moveToWishlist = useMoveToWishlist();
  const t = useT();
  const { product } = item;
  const soldOut = item.notice === "OUT_OF_STOCK";
  const max = Math.min(product.stock, MAX_CART_LINE_QUANTITY);

  if (compact) return <DrawerLine item={item} id={id} />;

  return (
    <li
      id={id}
      tabIndex={-1}
      className={cn(
        "grid scroll-mt-4 grid-cols-[4rem_1fr] gap-4 py-4 focus:outline-2 focus:outline-offset-2 focus:outline-ring",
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
          coverSize="M"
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
              {t(`format.${product.format}.label`)} ·{" "}
              {t("line.each", { price: formatCents(item.unitPriceCents) })}
            </p>
          </div>
          <p className="shrink-0 font-serif font-semibold text-ink tabular-nums">
            {soldOut ? "–" : formatCents(item.lineTotalCents)}
          </p>
        </div>

        {item.notice && (
          <p className={cn("rounded-xs px-2 py-1 text-xs", NOTICE_TONE[item.notice])}>
            {NOTICE[item.notice](item, t)}
          </p>
        )}

        <CartLineGift item={item} compact={compact} />

        <div className="flex items-center justify-between gap-3">
          {soldOut ? (
            <span />
          ) : (
            <QuantityStepper
              value={item.quantity}
              max={max}
              label={t("line.quantityOf", { title: product.title })}
              onChange={(next) => cart.changeQuantity(product.id, next - item.quantity)}
            />
          )}
          <button
            type="button"
            onClick={() => cart.remove(product, item.quantity, item.gift)}
            className={cn(lineAction, "hover:text-danger")}
          >
            {t("common.remove")}
            <span className="sr-only"> {product.title}</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <button type="button" onClick={() => cart.saveForLater(product)} className={lineAction}>
            {t("line.saveForLater")}
            <span className="sr-only"> {product.title}</span>
          </button>
          <button type="button" onClick={() => moveToWishlist(product)} className={lineAction}>
            {t("line.moveToWishlist")}
            <span className="sr-only"> {product.title}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

/** The removal's two phases: the row fades and slides 12px right, then folds shut. */
const FADE_MS = 140;
const FOLD_MS = 220;

/**
 * ★ A book in the cart drawer: the edition's cover (72px), title, author, format and
 * language, the line price in the catalog's quiet weight, a square stepper whose number
 * rolls, and the line's actions. Thin rules between books, no cards. Removing it: the
 * row fades and slides 12px right (140ms), then folds to nothing (220ms) so the books
 * below move up, and only then is it taken out of the cart (the "Removed · Undo" toast
 * follows the server's answer as before). With reduced motion it goes at once.
 */
function DrawerLine({ item, id }: { item: CartItem; id?: string }) {
  const cart = useCartActions();
  const moveToWishlist = useMoveToWishlist();
  const t = useT();
  const [leaving, setLeaving] = useState(false);
  const { product } = item;
  const soldOut = item.notice === "OUT_OF_STOCK";
  const max = Math.min(product.stock, MAX_CART_LINE_QUANTITY);

  const remove = () => {
    if (leaving) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      cart.remove(product, item.quantity, item.gift);
      return;
    }
    setLeaving(true);
    window.setTimeout(() => cart.remove(product, item.quantity, item.gift), FADE_MS + FOLD_MS);
  };

  return (
    <li
      id={id}
      tabIndex={-1}
      style={{
        transitionDuration: `${FOLD_MS}ms`,
        transitionDelay: leaving ? `${FADE_MS}ms` : undefined,
      }}
      className={cn(
        "grid scroll-mt-4 border-b border-ink/15 transition-[grid-template-rows,border-color] ease-page last:border-0 focus:outline-2 focus:-outline-offset-2 focus:outline-ink",
        leaving ? "grid-rows-[0fr] border-transparent" : "grid-rows-[1fr]",
      )}
    >
      <div
        className={cn(
          "min-h-0 overflow-hidden transition-[opacity,translate] ease-page",
          leaving && "translate-x-3 opacity-0",
        )}
        style={{ transitionDuration: `${FADE_MS}ms` }}
        inert={leaving}
      >
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-4 py-4">
          <Link href={routes.book(product.slug)} tabIndex={-1} aria-hidden className="self-start">
            <BookCover
              title={product.title}
              authorNames={product.authorNames}
              coverId={product.coverId}
              imageUrl={product.coverUrl}
              genreSlug={product.genre.slug}
              sizes="72px"
              coverSize="M"
              className={cn(soldOut && "opacity-50 grayscale")}
            />
          </Link>
          <div className="grid min-w-0 content-start gap-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={routes.book(product.slug)}
                  className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {product.title}
                </Link>
                <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted">
                  {product.authorNames}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t(`format.${product.format}.label`)} · {t(`language.${product.language}`)}
                  {item.quantity > 1 && (
                    <> · {t("line.each", { price: formatCents(item.unitPriceCents) })}</>
                  )}
                </p>
              </div>
              <p className="shrink-0 text-base leading-[1.3] font-medium text-ink tabular-nums">
                {soldOut ? "–" : formatCents(item.lineTotalCents)}
              </p>
            </div>

            {item.notice && (
              <p className={cn("px-2 py-1 text-xs", NOTICE_TONE[item.notice])}>
                {NOTICE[item.notice](item, t)}
              </p>
            )}

            <CartLineGift item={item} compact />

            <div className="flex items-center justify-between gap-3">
              {soldOut ? (
                <span />
              ) : (
                <QuantityStepper
                  value={item.quantity}
                  max={max}
                  rolling
                  label={t("line.quantityOf", { title: product.title })}
                  onChange={(next) => cart.changeQuantity(product.id, next - item.quantity)}
                  className="rounded-none border-ink/25 bg-transparent"
                />
              )}
              <button
                type="button"
                onClick={remove}
                className={cn(lineAction, "hover:text-danger")}
              >
                {t("common.remove")}
                <span className="sr-only"> {product.title}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <button
                type="button"
                onClick={() => cart.saveForLater(product)}
                className={cn(lineAction, "text-xs")}
              >
                {t("line.saveForLater")}
                <span className="sr-only"> {product.title}</span>
              </button>
              <button
                type="button"
                onClick={() => moveToWishlist(product)}
                className={cn(lineAction, "text-xs")}
              >
                {t("line.moveToWishlist")}
                <span className="sr-only"> {product.title}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
