"use client";

import { freeShippingProgress } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";
import { cn } from "@/lib/utils";

/**
 * ★ Free-shipping progress in the cart (CHECKLIST 25.7): "6,10 € more for free standard
 * shipping" with a bar, or "Standard shipping is free" once the subtotal reaches the
 * threshold (`SHIPPING.STANDARD.freeFromCents`, the rule checkout uses). The sentence is
 * a polite live region, so a screen reader hears it change with the cart.
 */
export function FreeShippingProgress({ subtotalCents }: { subtotalCents: number }) {
  const { thresholdCents, remainingCents, reached, percent } = freeShippingProgress(subtotalCents);
  return (
    <div className="grid gap-1.5">
      <p aria-live="polite" className={cn("text-sm", reached ? "text-success" : "text-ink")}>
        {reached ? (
          "Standard shipping is free."
        ) : (
          <>
            <span className="font-medium tabular-nums">{formatCents(remainingCents)}</span> more for
            free standard shipping.
          </>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Towards free standard shipping"
        aria-valuemin={0}
        aria-valuemax={thresholdCents}
        aria-valuenow={Math.min(subtotalCents, thresholdCents)}
        aria-valuetext={
          reached
            ? "Free standard shipping reached"
            : `${formatCents(subtotalCents)} of ${formatCents(thresholdCents)}`
        }
        className="h-1.5 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none",
            reached ? "bg-success" : "bg-accent",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
