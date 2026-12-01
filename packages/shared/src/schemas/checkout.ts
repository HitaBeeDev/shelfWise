import { z } from "zod";

import { type Address, addressSchema, deliverableAddressSchema } from "./address";
import { centsSchema, emailSchema, idSchema } from "./common";
import { appliedGiftCardSchema, GIFT_CARDS_PER_ORDER, giftCardCodeSchema } from "./gift-card";
import { paymentProviderSchema } from "./payment";
import { promoCodeInputSchema } from "./promo";

/** Books are taxed at 7% in Germany, in basis points (DECISIONS D6). */
export const BOOK_VAT_RATE_BPS = 700;

export const shippingMethodSchema = z.enum(["STANDARD", "EXPRESS"]);
export type ShippingMethod = z.infer<typeof shippingMethodSchema>;

/**
 * Shipping prices, gross cents. One rule for the API, the mock and the checkout UI (the UI
 * shows them before an order exists; the server still computes the real total).
 */
export const SHIPPING = {
  STANDARD: {
    cents: 395,
    freeFromCents: 2500,
    days: "2–4 working days",
    workingDays: { min: 2, max: 4 },
  },
  EXPRESS: {
    cents: 795,
    freeFromCents: null,
    days: "next working day",
    workingDays: { min: 1, max: 1 },
  },
} as const satisfies Record<
  ShippingMethod,
  {
    cents: number;
    freeFromCents: number | null;
    /** Shown in checkout and on /prices; `workingDays` is the same rule as numbers. */
    days: string;
    /** Working days from dispatch to arrival (see `deliveryEstimate`). */
    workingDays: { min: number; max: number };
  }
>;

export function shippingCentsFor(subtotalCents: number, method: ShippingMethod): number {
  const rate = SHIPPING[method];
  return rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents ? 0 : rate.cents;
}

/**
 * ★ How far a cart's subtotal is from free standard shipping (CHECKLIST 25.7), by the same
 * rule as `shippingCentsFor`: free from the threshold on, so `remainingCents` is 0 there.
 * `percent` is rounded down, so it says 100 only once shipping really is free.
 */
export function freeShippingProgress(subtotalCents: number): {
  thresholdCents: number;
  remainingCents: number;
  reached: boolean;
  percent: number;
} {
  const thresholdCents = SHIPPING.STANDARD.freeFromCents;
  const remainingCents = Math.max(0, thresholdCents - subtotalCents);
  return {
    thresholdCents,
    remainingCents,
    reached: remainingCents === 0,
    percent: Math.min(100, Math.floor((Math.max(0, subtotalCents) * 100) / thresholdCents)),
  };
}

/** Where we ship. Same rates for all three. */
export const SHIPPING_COUNTRIES = [
  { code: "DE", name: "Germany" },
  { code: "AT", name: "Austria" },
  { code: "CH", name: "Switzerland" },
] as const;

/* ── Pickup points and delivery notes (CHECKLIST 25.7, demo only) ─────────── */

export const DELIVERY_NOTE_MAX = 200;

export const DELIVERY_POINT_TYPES = ["PACKSTATION", "POSTFILIALE"] as const;
export const deliveryPointTypeSchema = z.enum(DELIVERY_POINT_TYPES);
export type DeliveryPointType = z.infer<typeof deliveryPointTypeSchema>;
export const DELIVERY_POINT_LABEL: Record<DeliveryPointType, string> = {
  PACKSTATION: "Packstation",
  POSTFILIALE: "Postfiliale",
};

/**
 * ★ Delivery to a DHL Packstation or Postfiliale instead of a home address (CHECKLIST
 * 25.7). A portfolio demo: the points come from `demoPickupPoints` (made-up), nothing is
 * booked with DHL. As DHL needs it: the point's 3-digit number and the customer's
 * Postnummer (DHL customer number, 6–10 digits). Germany only, standard shipping only
 * (express doesn't go to lockers).
 */
export const deliveryPointSchema = z.object({
  type: deliveryPointTypeSchema,
  number: z
    .string()
    .trim()
    .regex(/^\d{3}$/, "Pick a Packstation or Postfiliale"),
  postNumber: z
    .string()
    .trim()
    .regex(
      /^\d{6,10}$/,
      "Enter your Postnummer: the 6 to 10 digits from the DHL app or customer card",
    ),
});
export type DeliveryPoint = z.infer<typeof deliveryPointSchema>;

/**
 * The address DHL expects for a pickup point: name, "Packstation 123", "Postnummer …",
 * postal code and town of the point. Built on the server from the point, so the address
 * line can't disagree with it.
 */
export function pickupPointAddress(
  point: DeliveryPoint,
  address: Pick<Address, "fullName" | "postalCode" | "city">,
): Address {
  return {
    fullName: address.fullName,
    line1: `${DELIVERY_POINT_LABEL[point.type]} ${point.number}`,
    line2: `Postnummer ${point.postNumber}`,
    postalCode: address.postalCode,
    city: address.city,
    country: "DE",
  };
}

/** No prices or totals: the server computes them from the cart. */
export const checkoutInputSchema = z
  .object({
    email: emailSchema,
    shippingAddress: deliverableAddressSchema,
    /**
     * A separate billing address (CHECKLIST 25.7), e.g. a gift sent to someone else. Null or
     * left out: the shipping address is the billing address. Same rules (DE, AT, CH).
     */
    billingAddress: deliverableAddressSchema.nullable().optional(),
    shippingMethod: shippingMethodSchema,
    /** Null / left out: delivery to the shipping address (home). */
    deliveryPoint: deliveryPointSchema.nullable().optional(),
    /** For the driver ("leave it with the neighbour at no. 5"); home delivery only. */
    deliveryNote: z
      .string()
      .trim()
      .max(DELIVERY_NOTE_MAX, `Keep it under ${DELIVERY_NOTE_MAX} characters`)
      .optional(),
    ...paymentExtrasShape(),
  })
  .superRefine((v, ctx) => {
    if (!v.deliveryPoint) return;
    if (v.shippingAddress.country !== "DE") {
      ctx.addIssue({
        code: "custom",
        path: ["shippingAddress", "country"],
        message:
          "Choose Germany or home delivery: Packstations and Postfilialen are in Germany only",
      });
    }
    if (v.shippingMethod !== "STANDARD") {
      ctx.addIssue({
        code: "custom",
        path: ["shippingMethod"],
        message:
          "Choose Standard or home delivery: Express doesn't go to a Packstation or Postfiliale",
      });
    }
  });
export type CheckoutInput = z.infer<typeof checkoutInputSchema>;

export const orderTotalsSchema = z.object({
  subtotalCents: centsSchema,
  /** The shipping price before any promo code. */
  shippingCents: centsSchema,
  /**
   * Taken off the shipping by a promo code (CHECKLIST 25.8). Never off the books
   * (Buchpreisbindung): at most `shippingCents`. Default for older APIs.
   */
  shippingDiscountCents: centsSchema.default(0),
  /** The VAT already included in the gross total, not added on top. */
  vatCents: centsSchema,
  /** What the order costs: subtotal + shipping − shipping discount. */
  totalCents: centsSchema,
  /**
   * Paid with gift cards (a means of payment, not a discount: the total and its VAT don't
   * change). The rest, `amountDue()`, is what the payment method is charged.
   */
  giftCardCents: centsSchema.default(0),
});
export type OrderTotals = z.infer<typeof orderTotalsSchema>;

/**
 * ★ The one VAT rule: the VAT already contained in a gross amount, gross × 7 / 107,
 * rounded to the cent. Prices are gross by law (DECISIONS D2/D6), so VAT is extracted,
 * never added, and never changes the price. Every caller (API checkout, checkout summary,
 * mock, seed) goes through this, via `orderTotals()`; a test fails if another formula
 * appears. Integer cents only: anything else is a bug upstream.
 */
export function vatFromGross(grossCents: number, rateBps: number = BOOK_VAT_RATE_BPS): number {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError(`Gross amount must be whole, non-negative cents: ${grossCents}`);
  }
  return Math.round((grossCents * rateBps) / (10_000 + rateBps));
}

/**
 * Totals of an order from its gross subtotal and shipping method. The one rule used by
 * the checkout summary (before the order exists), the mock and the API. Shipping on
 * books follows the books' 7% rate, so VAT is taken from the whole total.
 */
export function orderTotals(
  subtotalCents: number,
  method: ShippingMethod,
  /** From `evaluatePromoCode` and `applyGiftCards`; both 0 without codes. */
  extras: { shippingDiscountCents?: number; giftCardCents?: number } = {},
): OrderTotals {
  const shippingCents = shippingCentsFor(subtotalCents, method);
  // A promo code only ever reaches the shipping (Buchpreisbindung).
  const shippingDiscountCents = Math.min(extras.shippingDiscountCents ?? 0, shippingCents);
  const totalCents = subtotalCents + shippingCents - shippingDiscountCents;
  return {
    subtotalCents,
    shippingCents,
    shippingDiscountCents,
    vatCents: vatFromGross(totalCents),
    totalCents,
    giftCardCents: Math.min(extras.giftCardCents ?? 0, totalCents),
  };
}

/** ★ What the payment method is charged: the total minus what gift cards pay. */
export const amountDue = (totals: Pick<OrderTotals, "totalCents" | "giftCardCents">) =>
  totals.totalCents - totals.giftCardCents;

export const checkoutResponseSchema = z.object({
  orderId: idSchema,
  orderNumber: z.string().min(1),
  totals: orderTotalsSchema,
  /** Stripe PaymentIntent client secret for the Payment Element (or the demo provider's). */
  clientSecret: z.string().min(1),
  /**
   * Who takes the payment (CHECKLIST 25.8): Stripe's Payment Element, or the demo provider's
   * simulated methods. Default for older APIs.
   */
  paymentProvider: paymentProviderSchema.default("stripe"),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;

/**
 * `POST /orders/:number/payment` (CHECKLIST 25.8): the PENDING order's PaymentIntent again,
 * with what the payment form needs to fill in (the checkout page had it in memory).
 */
export const orderPaymentResponseSchema = checkoutResponseSchema.extend({
  email: emailSchema,
  /** The billing address (the shipping address when there is no separate one). */
  billingAddress: addressSchema,
});
export type OrderPaymentResponse = z.infer<typeof orderPaymentResponseSchema>;

/* ── Promo codes, gift cards, store credit at checkout (CHECKLIST 25.8) ──── */

/** The checkout fields for codes; shared by the order and the quote. */
function paymentExtrasShape() {
  return {
    /** One promo code (codes don't combine). Shipping only (Buchpreisbindung). */
    promoCode: promoCodeInputSchema.optional(),
    /** Gift card codes, applied in this order. */
    giftCardCodes: z
      .array(giftCardCodeSchema)
      .max(GIFT_CARDS_PER_ORDER, `At most ${GIFT_CARDS_PER_ORDER} gift cards per order`)
      .optional(),
    /** Signed in: spend the gift cards in the account's wallet too (after the codes). */
    useStoreCredit: z.boolean().optional(),
  };
}

/** `POST /checkout/quote`: the summary for these codes, before an order exists. */
export const checkoutQuoteInputSchema = z.object({
  shippingMethod: shippingMethodSchema,
  ...paymentExtrasShape(),
});
export type CheckoutQuoteInput = z.input<typeof checkoutQuoteInputSchema>;

export const checkoutQuoteSchema = z.object({
  totals: orderTotalsSchema,
  /** What the payment method would be charged. */
  amountDueCents: centsSchema,
  promo: z
    .object({ code: z.string(), description: z.string(), shippingDiscountCents: centsSchema })
    .nullable(),
  /** Why the code didn't apply ("SOMMER2026 expired on 2026-08-31."). */
  promoError: z.object({ code: z.string(), message: z.string() }).nullable(),
  giftCards: z.array(appliedGiftCardSchema),
  giftCardErrors: z.array(z.object({ code: z.string(), message: z.string() })),
  /** Signed in: the wallet's spendable balance (0 for guests). */
  storeCreditCents: centsSchema,
});
export type CheckoutQuote = z.infer<typeof checkoutQuoteSchema>;
