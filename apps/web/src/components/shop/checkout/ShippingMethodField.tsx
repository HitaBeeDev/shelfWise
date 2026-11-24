"use client";

import { SHIPPING, type ShippingMethod } from "@shelfwise/shared";
import { useController } from "react-hook-form";

import { formatCents } from "@/components/shop/PriceTag";
import { cn } from "@/lib/utils";

const LABEL: Record<ShippingMethod, string> = {
  STANDARD: "Standard (DHL)",
  EXPRESS: "Express (DHL Express)",
};

/**
 * Shipping methods as radio cards, each with its price for this cart. `expressUnavailable`:
 * why express can't be picked (a Packstation or Postfiliale, CHECKLIST 25.7).
 */
export function ShippingMethodField({
  subtotalCents,
  expressUnavailable,
}: {
  subtotalCents: number;
  expressUnavailable?: string;
}) {
  const { field } = useController({ name: "shippingMethod" });
  const methods = Object.keys(SHIPPING) as ShippingMethod[];

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium text-ink">Shipping method</legend>
      {methods.map((method) => {
        const rate = SHIPPING[method];
        const free = rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents;
        const off = method === "EXPRESS" && expressUnavailable !== undefined;
        return (
          <label
            key={method}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-sm border border-line-strong bg-surface px-4 py-3",
              "has-checked:border-ink has-checked:ring-1 has-checked:ring-ink",
              "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              "has-disabled:cursor-not-allowed has-disabled:opacity-60",
            )}
          >
            <input
              type="radio"
              name={field.name}
              value={method}
              checked={field.value === method}
              disabled={off}
              onChange={() => field.onChange(method)}
              onBlur={field.onBlur}
              className="size-4 accent-accent"
            />
            <span className="grid flex-1">
              <span className="font-medium text-ink">{LABEL[method]}</span>
              <span className="text-xs text-ink-muted">
                {off
                  ? expressUnavailable
                  : `${rate.days}${
                      rate.freeFromCents !== null && !free
                        ? ` · free from ${formatCents(rate.freeFromCents)}`
                        : ""
                    }`}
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
