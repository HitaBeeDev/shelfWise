"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import { useId, useState } from "react";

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
}

/**
 * Quantity stepper (capped by stock) + add button, and the gift options (CHECKLIST 25.1):
 * free gift wrap for the copies added, with an optional card message. The server caps the
 * quantity again; it's the authority.
 *
 * ★ Already in the cart (CHECKLIST 25.7): it says how many copies are there and the button
 * becomes "Add another copy", so a second copy is a choice, never an accident.
 */
export function AddToCart({ product, unavailableLabel }: AddToCartProps) {
  const cart = useCartActions();
  const t = useT();
  const { stock } = product;
  const max = Math.min(stock, MAX_CART_LINE_QUANTITY);
  const [quantity, setQuantity] = useState(1);
  const [isGift, setIsGift] = useState(false);
  const [message, setMessage] = useState("");
  const [giftError, setGiftError] = useState<string | null>(null);
  const id = useId();
  const inCart = useCartStore((s) =>
    s.cart?.items.find((i) => i.product.id === product.id),
  )?.quantity;
  const room = max - (inCart ?? 0);

  const add = () => {
    // The note above the button says what's in the cart: adding more here is deliberate.
    const again = { again: true };
    // Not ticked: no gift field at all, so a line already wrapped in the cart stays wrapped.
    if (!isGift) return void cart.add(product, quantity, undefined, again);
    const result = giftFromMessage(message);
    if (!result.ok) return setGiftError(result.error);
    cart.add(product, quantity, result.gift, again);
  };

  if (stock === 0) {
    return (
      <Button size="lg" disabled className="w-full">
        {unavailableLabel ?? t("addToCart.soldOut")}
      </Button>
    );
  }

  if (inCart !== undefined && room <= 0) {
    return <InCartNote copies={inCart}>{t("addToCart.allCopies")}</InCartNote>;
  }

  const stepper =
    "grid size-11 place-items-center text-lg text-ink hover:bg-surface-sunken disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

  return (
    <div className="grid gap-3">
      {inCart !== undefined && <InCartNote copies={inCart} />}
      <div className="flex gap-3">
        <div className="flex items-center rounded-sm border border-line-strong bg-surface">
          <button
            type="button"
            aria-label={t("common.oneLess")}
            aria-controls={id}
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className={stepper}
          >
            −
          </button>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={1}
            max={inCart === undefined ? max : room}
            value={quantity}
            aria-label={t("common.quantity")}
            onChange={(e) => {
              const n = Number(e.currentTarget.value);
              const cap = inCart === undefined ? max : room;
              if (Number.isFinite(n)) setQuantity(Math.min(cap, Math.max(1, Math.round(n))));
            }}
            className="h-11 w-12 [appearance:textfield] bg-transparent text-center tabular-nums focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label={t("common.oneMore")}
            aria-controls={id}
            disabled={quantity >= (inCart === undefined ? max : room)}
            onClick={() => setQuantity((q) => Math.min(inCart === undefined ? max : room, q + 1))}
            className={stepper}
          >
            +
          </button>
        </div>
        <Button size="lg" className="flex-1" onClick={add}>
          {inCart !== undefined
            ? quantity === 1
              ? t("addToCart.another")
              : t("addToCart.more", { count: quantity })
            : t(isGift ? "addToCart.asGift" : "addToCart.add")}
        </Button>
      </div>
      <Checkbox
        checked={isGift}
        onChange={(e) => setIsGift(e.currentTarget.checked)}
        label={
          <span className="flex items-center gap-1.5">
            <GiftIcon className="text-accent" />
            {t("addToCart.isGift")}
          </span>
        }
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
