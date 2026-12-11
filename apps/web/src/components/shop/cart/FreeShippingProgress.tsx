"use client";

import { freeShippingProgress } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useRich } from "@/i18n/client/use-rich";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/**
 * A polite live region, so a screen reader hears it change with the cart.
 */
export function FreeShippingProgress({ subtotalCents }: { subtotalCents: number }) {
  const { thresholdCents, remainingCents, reached, percent } = freeShippingProgress(subtotalCents);
  const t = useT();
  const rich = useRich();
  return (
    <div className="grid gap-1.5">
      <p aria-live="polite" className={cn("text-sm", reached ? "text-success" : "text-ink")}>
        {reached
          ? t("freeShipping.reached")
          : rich(
              "freeShipping.more",
              { b: <span className="font-medium tabular-nums" /> },
              { amount: formatCents(remainingCents) },
            )}
      </p>
      <div
        role="progressbar"
        aria-label={t("freeShipping.label")}
        aria-valuemin={0}
        aria-valuemax={thresholdCents}
        aria-valuenow={Math.min(subtotalCents, thresholdCents)}
        aria-valuetext={
          reached
            ? t("freeShipping.reachedValue")
            : t("freeShipping.value", {
                amount: formatCents(subtotalCents),
                threshold: formatCents(thresholdCents),
              })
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
