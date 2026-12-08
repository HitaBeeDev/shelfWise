"use client";

import { SHIPPING, type ShippingMethod } from "@shelfwise/shared";
import { useController } from "react-hook-form";

import { formatCents } from "@/components/shop/PriceTag";
import { useT } from "@/i18n/client";

import { choiceRow } from "./checkout-styles";

/**
 * Shipping methods as selectable rows, each with its price for this cart and its
 * simulated timing (the demo ships nothing). `expressUnavailable`:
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
  const t = useT();

  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{t("step.shippingMethod")}</legend>
      {methods.map((method) => {
        const rate = SHIPPING[method];
        const free = rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents;
        const off = method === "EXPRESS" && expressUnavailable !== undefined;
        return (
          <label key={method} className={choiceRow}>
            <input
              type="radio"
              name={field.name}
              value={method}
              checked={field.value === method}
              disabled={off}
              onChange={() => field.onChange(method)}
              onBlur={field.onBlur}
            />
            <span className="grid flex-1">
              <span className="font-medium text-ink">{t(`shipMethod.${method}`)}</span>
              <span className="text-xs text-ink-muted">
                {off
                  ? expressUnavailable
                  : `${t(`shipMethod.days.${method}`)}${
                      rate.freeFromCents !== null && !free
                        ? t("shipMethod.freeFrom", { amount: formatCents(rate.freeFromCents) })
                        : ""
                    }`}
              </span>
            </span>
            <span className="text-sm font-medium text-ink tabular-nums">
              {free ? t("common.free") : formatCents(rate.cents)}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
