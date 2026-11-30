"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import { type ReactNode, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { giftFromMessage, GiftMessageField } from "@/components/shop/gift/GiftMessageField";
import { GiftIcon } from "@/components/shop/gift/GiftNote";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Link, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { useCartStore } from "@/stores/cartStore";

interface AddToCartProps {
  product: ProductSummary;
  /** On the disabled button when the stock is 0 ("Temporarily unavailable" / "Out of print"). */
  unavailableLabel?: string;
  /** Square buttons beside the main button (wishlist, bookshelf), in every state. */
  actions?: ReactNode;
}

/**
 * One button that adds one copy, and the gift options (CHECKLIST 25.1): free gift wrap,
 * with an optional card message. No quantity stepper: people rarely buy several copies of
 * a book, and the cart changes the number. The server caps the quantity; it's the authority.
 *
 * ★ Already in the cart (CHECKLIST 25.7): it says how many copies are there and the button
 * becomes "Add another copy", so a second copy is a choice, never an accident.
 */
export function AddToCart({ product, unavailableLabel, actions }: AddToCartProps) {
  const cart = useCartActions();
  const t = useT();
  const { stock } = product;
  const max = Math.min(stock, MAX_CART_LINE_QUANTITY);
  const [isGift, setIsGift] = useState(false);
  const [message, setMessage] = useState("");
  const [giftError, setGiftError] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const inCart = useCartStore((s) =>
    s.cart?.items.find((i) => i.product.id === product.id),
  )?.quantity;
  const room = max - (inCart ?? 0);

  const add = () => {
    // The note above the button says what's in the cart: adding more here is deliberate.
    const again = { again: true };
    // Not ticked: no gift field at all, so a line already wrapped in the cart stays wrapped.
    if (!isGift) return void cart.add(product, 1, undefined, again);
    const result = giftFromMessage(message);
    if (!result.ok) {
      setGiftOpen(true); // the message is inside: show what's wrong with it
      return setGiftError(result.error);
    }
    cart.add(product, 1, result.gift, again);
  };

  if (stock === 0) {
    return (
      <div className="flex gap-2">
        <Button size="lg" disabled className="min-w-0 flex-1">
          {unavailableLabel ?? t("addToCart.soldOut")}
        </Button>
        {actions}
      </div>
    );
  }

  if (inCart !== undefined && room <= 0) {
    return (
      <div className="grid gap-3">
        <InCartNote copies={inCart}>{t("addToCart.allCopies")}</InCartNote>
        {actions && <div className="flex justify-end gap-2">{actions}</div>}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {inCart !== undefined && <InCartNote copies={inCart} />}
      <div className="flex gap-2">
        <Button size="lg" className="min-w-0 flex-1" onClick={add}>
          {inCart !== undefined
            ? t("addToCart.another")
            : t(isGift ? "addToCart.asGift" : "addToCart.add")}
        </Button>
        {actions}
      </div>
      {/* Collapsed: most books aren't gifts. Opening it to look changes nothing; the box
          inside makes it one, and the summary says so while closed. */}
      <details
        open={giftOpen}
        onToggle={(e) => setGiftOpen(e.currentTarget.open)}
        className="group text-sm"
      >
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="size-4 text-ink-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
          >
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <GiftIcon className="text-accent" />
          <span className="font-medium">{t("addToCart.giftSummary")}</span>
          <span className={isGift ? "text-accent" : "text-ink-muted"}>
            · {t(isGift ? "addToCart.giftOn" : "addToCart.giftSummaryHint")}
          </span>
        </summary>
        <div className="mt-3 grid gap-3 pl-5.5">
          <Checkbox
            checked={isGift}
            onChange={(e) => setIsGift(e.currentTarget.checked)}
            label={t("addToCart.isGift")}
            description={t("addToCart.giftHint")}
          />
          {isGift && (
            <GiftMessageField
              value={message}
              onChange={(value) => {
                setMessage(value);
                setGiftError(null);
              }}
              error={giftError}
            />
          )}
        </div>
      </details>
    </div>
  );
}

/** "1 copy already in your cart · View cart", above the add button. */
function InCartNote({ copies, children }: { copies: number; children?: React.ReactNode }) {
  const t = useT();
  return (
    <p role="status" className="rounded-sm bg-surface-sunken px-3 py-2 text-sm text-ink">
      <span className="font-medium">
        {t(copies === 1 ? "addToCart.inCart.one" : "addToCart.inCart.other", { count: copies })}
      </span>{" "}
      {children}{" "}
      <Link href={routes.cart()} className="text-accent underline-offset-4 hover:underline">
        {t("common.viewCart")}
      </Link>
    </p>
  );
}
