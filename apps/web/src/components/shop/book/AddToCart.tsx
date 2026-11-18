"use client";

import { MAX_CART_LINE_QUANTITY, type ProductSummary } from "@shelfwise/shared";
import { useId, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { giftFromMessage, GiftMessageField } from "@/components/shop/gift/GiftMessageField";
import { GiftIcon } from "@/components/shop/gift/GiftNote";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";

interface AddToCartProps {
  product: ProductSummary;
  /** On the disabled button when the stock is 0 ("Temporarily unavailable" / "Out of print"). */
  unavailableLabel?: string;
}

/**
 * Quantity stepper (capped by stock) + add button, and the gift options (CHECKLIST 25.1):
 * free gift wrap for the copies added, with an optional card message. The server caps the
 * quantity again; it's the authority.
 */
export function AddToCart({ product, unavailableLabel = "Sold out" }: AddToCartProps) {
  const cart = useCartActions();
  const { stock } = product;
  const max = Math.min(stock, MAX_CART_LINE_QUANTITY);
  const [quantity, setQuantity] = useState(1);
  const [isGift, setIsGift] = useState(false);
  const [message, setMessage] = useState("");
  const [giftError, setGiftError] = useState<string | null>(null);
  const id = useId();

  const add = () => {
    // Not ticked: no gift field at all, so a line already wrapped in the cart stays wrapped.
    if (!isGift) return cart.add(product, quantity);
    const result = giftFromMessage(message);
    if (!result.ok) return setGiftError(result.error);
    cart.add(product, quantity, result.gift);
  };

  if (stock === 0) {
    return (
      <Button size="lg" disabled className="w-full">
        {unavailableLabel}
      </Button>
    );
  }

  const stepper =
    "grid size-11 place-items-center text-lg text-ink hover:bg-surface-sunken disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

  return (
    <div className="grid gap-3">
      <div className="flex gap-3">
        <div className="flex items-center rounded-sm border border-line-strong bg-surface">
          <button
            type="button"
            aria-label="One less"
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
            max={max}
            value={quantity}
            aria-label="Quantity"
            onChange={(e) => {
              const n = Number(e.currentTarget.value);
              if (Number.isFinite(n)) setQuantity(Math.min(max, Math.max(1, Math.round(n))));
            }}
            className="h-11 w-12 [appearance:textfield] bg-transparent text-center tabular-nums focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            aria-label="One more"
            aria-controls={id}
            disabled={quantity >= max}
            onClick={() => setQuantity((q) => Math.min(max, q + 1))}
            className={stepper}
          >
            +
          </button>
        </div>
        <Button size="lg" className="flex-1" onClick={add}>
          {isGift ? "Add to cart as a gift" : "Add to cart"}
        </Button>
      </div>
      <Checkbox
        checked={isGift}
        onChange={(e) => setIsGift(e.currentTarget.checked)}
        label={
          <span className="flex items-center gap-1.5">
            <GiftIcon className="text-accent" />
            This is a gift
          </span>
        }
        description="Free gift wrap for every copy, with a card if you write a message."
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
