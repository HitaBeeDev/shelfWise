"use client";

import { MAX_CART_LINE_QUANTITY } from "@shelfwise/shared";
import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useAddToCart } from "@/lib/queries/cart";

interface AddToCartProps {
  productId: string;
  title: string;
  stock: number;
}

/** Quantity stepper (capped by stock) + add button. The server caps again; it's the authority. */
export function AddToCart({ productId, title, stock }: AddToCartProps) {
  const addToCart = useAddToCart();
  const max = Math.min(stock, MAX_CART_LINE_QUANTITY);
  const [quantity, setQuantity] = useState(1);
  const id = useId();

  if (stock === 0) {
    return (
      <Button size="lg" disabled className="w-full">
        Sold out
      </Button>
    );
  }

  const stepper =
    "grid size-11 place-items-center text-lg text-ink hover:bg-surface-sunken disabled:opacity-40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

  return (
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
      <Button
        size="lg"
        className="flex-1"
        loading={addToCart.isPending}
        onClick={() => addToCart.mutate({ productId, title, quantity })}
      >
        Add to cart
      </Button>
    </div>
  );
}
