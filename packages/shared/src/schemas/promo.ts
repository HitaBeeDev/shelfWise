import { z } from "zod";

import type { ShippingMethod } from "./checkout";

/*
 * ★ Promotional codes under the Buchpreisbindung (CHECKLIST 25.8, DECISIONS: "no
 * discounts on new books"). The BuchPrG fixes the price of every new book, so a code may
 * never lower a book's price, the subtotal, or "the order" in a way that comes out of the
 * books. What the law leaves open: shipping (and non-book items, which this shop doesn't
 * sell). So every code here discounts **shipping only**, and `evaluatePromoCode` can't
 * return more than the shipping price. A portfolio demo: the codes are a constant, not an
 * admin feature.
 *
 * Rules shown to the customer:
 * - one code per order: codes don't combine (a second one replaces the first)
 * - gift cards are a means of payment, not a discount: they combine with a code
 * - each code has a validity window and a minimum spend (book subtotal, fixed prices)
 */

export const PROMO_CODE_MAX = 32;

/** Codes are case- and space-insensitive: " versandfrei " is VERSANDFREI. */
export const normalizePromoCode = (code: string) => code.replace(/\s+/g, "").toUpperCase();

export const promoCodeInputSchema = z
  .string()
  .trim()
  .max(PROMO_CODE_MAX, "That's not one of our codes")
  .transform(normalizePromoCode);

export interface PromoCode {
  code: string;
  /** What the customer reads next to the applied code. */
  description: string;
  /** Free shipping, or a percentage of the shipping price. */
  discount: { kind: "FREE_SHIPPING" } | { kind: "SHIPPING_PERCENT"; percent: number };
  /** Shipping methods it applies to. */
  methods: readonly ShippingMethod[];
  /** Book subtotal needed, gross cents. */
  minSubtotalCents: number;
  /** First and last day it works (inclusive, Europe/Berlin `YYYY-MM-DD`). */
  validFrom: string;
  validUntil: string;
}

/** The demo's codes. SOMMER2026 has expired and WINTER2027 hasn't started: both say so. */
export const PROMO_CODES: readonly PromoCode[] = [
  {
    code: "VERSANDFREI",
    description: "Free standard shipping from €15",
    discount: { kind: "FREE_SHIPPING" },
    methods: ["STANDARD"],
    minSubtotalCents: 1500,
    validFrom: "2026-01-01",
    validUntil: "2027-12-31",
  },
  {
    code: "EXPRESS50",
    description: "Half-price express shipping",
    discount: { kind: "SHIPPING_PERCENT", percent: 50 },
    methods: ["EXPRESS"],
    minSubtotalCents: 0,
    validFrom: "2026-01-01",
    validUntil: "2027-12-31",
  },
  {
    code: "SOMMER2026",
    description: "Free shipping all summer",
    discount: { kind: "FREE_SHIPPING" },
    methods: ["STANDARD", "EXPRESS"],
    minSubtotalCents: 0,
    validFrom: "2026-06-01",
    validUntil: "2026-08-31",
  },
  {
    code: "WINTER2027",
    description: "Free express shipping in January",
    discount: { kind: "FREE_SHIPPING" },
    methods: ["EXPRESS"],
    minSubtotalCents: 0,
    validFrom: "2027-01-01",
    validUntil: "2027-01-31",
  },
];

export type PromoProblem =
  "UNKNOWN" | "EXPIRED" | "NOT_YET_VALID" | "MIN_SPEND" | "WRONG_METHOD" | "NOTHING_TO_DISCOUNT";

export type PromoResult =
  | { ok: true; code: string; description: string; shippingDiscountCents: number }
  | { ok: false; code: string; problem: PromoProblem; message: string };

const euros = (cents: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);

/**
 * ★ Is this code valid for this order, and what does it take off the **shipping**? Pure,
 * so the checkout summary, the mock and the API answer alike. `today` is the Berlin day.
 */
export function evaluatePromoCode(
  rawCode: string,
  order: { subtotalCents: number; shippingCents: number; method: ShippingMethod; today: string },
): PromoResult {
  const code = normalizePromoCode(rawCode);
  const promo = PROMO_CODES.find((p) => p.code === code);
  const no = (problem: PromoProblem, message: string): PromoResult => ({
    ok: false,
    code,
    problem,
    message,
  });
  if (!promo) return no("UNKNOWN", `"${code}" isn't a valid code.`);
  if (order.today > promo.validUntil) {
    return no("EXPIRED", `${code} expired on ${promo.validUntil}.`);
  }
  if (order.today < promo.validFrom) {
    return no("NOT_YET_VALID", `${code} starts on ${promo.validFrom}.`);
  }
  if (!promo.methods.includes(order.method)) {
    return no(
      "WRONG_METHOD",
      `${code} is for ${promo.methods.map((m) => m.toLowerCase()).join(" or ")} shipping only.`,
    );
  }
  if (order.subtotalCents < promo.minSubtotalCents) {
    return no(
      "MIN_SPEND",
      `${code} needs ${euros(promo.minSubtotalCents)} of books; add ${euros(
        promo.minSubtotalCents - order.subtotalCents,
      )} more.`,
    );
  }
  if (order.shippingCents === 0) {
    return no(
      "NOTHING_TO_DISCOUNT",
      `Shipping is already free, so ${code} has nothing to take off.`,
    );
  }
  const shippingDiscountCents =
    promo.discount.kind === "FREE_SHIPPING"
      ? order.shippingCents
      : Math.round((order.shippingCents * promo.discount.percent) / 100);
  return {
    ok: true,
    code,
    description: promo.description,
    // Never more than the shipping: a code can't reach the books (BuchPrG).
    shippingDiscountCents: Math.min(shippingDiscountCents, order.shippingCents),
  };
}
