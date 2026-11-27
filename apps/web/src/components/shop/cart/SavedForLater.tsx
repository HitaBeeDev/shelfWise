"use client";

import type { ProductSummary, SavedCartItem } from "@shelfwise/shared";

import { useUser } from "@/components/providers/AuthProvider";
import { useCartActions } from "@/components/providers/CartProvider";
import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Link, useLocalizedRouter, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export const lineAction =
  "rounded-xs text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50";

/**
 * "Move to wishlist" for a cart or saved line: signed in it moves the book, signed out it
 * goes to sign in and back here (the wishlist belongs to an account).
 */
export function useMoveToWishlist() {
  const { user } = useUser();
  const cart = useCartActions();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  return (product: ProductSummary) =>
    user ? cart.moveToWishlist(product) : router.push(routes.signIn(pathname));
}

/**
 * ★ "Saved for later" below the cart (CHECKLIST 25.7): books kept out of the total, at
 * today's price (with the old one if it changed), each with Move to cart (not while sold
 * out), Move to wishlist and Remove.
 */
export function SavedForLater({ saved }: { saved: SavedCartItem[] }) {
  const cart = useCartActions();
  const moveToWishlist = useMoveToWishlist();
  const t = useT();
  if (saved.length === 0) return null;
  return (
    <section aria-labelledby="saved-heading" className="grid gap-2">
      <h2 id="saved-heading" className="font-serif text-2xl">
        {t("saved.title")} <span className="text-base text-ink-muted">({saved.length})</span>
      </h2>
      <p className="text-sm text-ink-muted">{t("saved.note")}</p>
      <ul className="divide-y divide-line">
        {saved.map((item) => {
          const { product } = item;
          return (
            <li key={item.id} className="grid grid-cols-[4rem_1fr] gap-4 py-4">
              <Link href={routes.book(product.slug)} tabIndex={-1} aria-hidden>
                <BookCover
                  title={product.title}
                  authorNames={product.authorNames}
                  coverId={product.coverId}
                  imageUrl={product.coverUrl}
                  genreSlug={product.genre.slug}
                  sizes="64px"
                  coverSize="M"
                  className={cn(!item.available && "opacity-50 grayscale")}
                />
              </Link>
              <div className="grid min-w-0 content-start gap-1.5">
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
                      {t(`format.${product.format}.label`)}
                      {item.quantity > 1 && t("saved.copies", { count: item.quantity })}
                      {item.gift && t("saved.gift")}
                    </p>
                  </div>
                  <p className="shrink-0 font-serif text-ink tabular-nums">
                    {formatCents(item.unitPriceCents)}
                  </p>
                </div>
                {!item.available && (
                  <p className="rounded-xs bg-danger-soft px-2 py-1 text-xs text-danger">
                    {t("saved.soldOut")}
                  </p>
                )}
                {item.available && item.previousUnitPriceCents !== null && (
                  <p className="rounded-xs bg-warning-soft px-2 py-1 text-xs text-warning">
                    {t("saved.priceChanged", {
                      was: formatCents(item.previousUnitPriceCents),
                      now: formatCents(item.unitPriceCents),
                    })}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <button
                    type="button"
                    disabled={!item.available}
                    onClick={() => cart.moveToCart(product)}
                    className={cn(lineAction, "font-medium text-ink")}
                  >
                    {t("line.moveToCart")}
                    <span className="sr-only"> {product.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveToWishlist(product)}
                    className={lineAction}
                  >
                    {t("line.moveToWishlist")}
                    <span className="sr-only"> {product.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cart.removeSaved(product)}
                    className={cn(lineAction, "hover:text-danger")}
                  >
                    {t("common.remove")}
                    <span className="sr-only"> {product.title}</span>
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
