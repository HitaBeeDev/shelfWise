"use client";

import { SHIPPING, type ShippingMethod } from "@shelfwise/shared";
import { useController } from "react-hook-form";

import { formatCents } from "@/components/shop/PriceTag";
import { cn } from "@/lib/utils";

const LABEL: Record<ShippingMethod, string> = {
  STANDARD: "Standard (DHL)",
  EXPRESS: "Express (DHL Express)",
};

/** Shipping methods as radio cards, each with its price for this cart. */
export function ShippingMethodField({ subtotalCents }: { subtotalCents: number }) {
  const { field } = useController({ name: "shippingMethod" });
  const methods = Object.keys(SHIPPING) as ShippingMethod[];

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium text-ink">Shipping method</legend>
      {methods.map((method) => {
        const rate = SHIPPING[method];
        const free = rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents;
        return (
          <label
            key={method}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-4 py-3",
              "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
            )}
          >
            <input
              type="radio"
              name={field.name}
              value={method}
              checked={field.value === method}
              onChange={() => field.onChange(method)}
              onBlur={field.onBlur}
              className="size-4 accent-accent"
            />
            <span className="grid flex-1">
              <span className="font-medium text-ink">{LABEL[method]}</span>
              <span className="text-xs text-ink-muted">
                {rate.days}
                {rate.freeFromCents !== null && !free
                  ? ` · free from ${formatCents(rate.freeFromCents)}`
                  : ""}
              </span>
            </span>
            <span className="font-serif font-semibold text-ink tabular-nums">
              {free ? "Free" : formatCents(rate.cents)}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
