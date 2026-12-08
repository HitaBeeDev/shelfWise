import { z } from "zod";

import { type Address, addressSchema, deliverableAddressSchema } from "./address";
import { centsSchema, emailSchema, idSchema } from "./common";
import { appliedGiftCardSchema, GIFT_CARDS_PER_ORDER, giftCardCodeSchema } from "./gift-card";
import { paymentProviderSchema } from "./payment";
import { promoCodeInputSchema } from "./promo";

/** Basis points (DECISIONS D6). */
export const BOOK_VAT_RATE_BPS = 700;

export const shippingMethodSchema = z.enum(["STANDARD", "EXPRESS"]);
export type ShippingMethod = z.infer<typeof shippingMethodSchema>;

/**
 * Gross cents. The UI shows these before an order exists; the server computes the real
 * total.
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
    days: string;
    /** From dispatch to arrival. */
    workingDays: { min: number; max: number };
  }
>;

export function shippingCentsFor(subtotalCents: number, method: ShippingMethod): number {
  const rate = SHIPPING[method];
  return rate.freeFromCents !== null && subtotalCents >= rate.freeFromCents ? 0 : rate.cents;
}

/**
 * `percent` is rounded down, so it only reads 100 once shipping really is free.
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

/** Same rates for all three. */
export const SHIPPING_COUNTRIES = [
  { code: "DE", name: "Germany" },
  { code: "AT", name: "Austria" },
  { code: "CH", name: "Switzerland" },
] as const;

// Pickup points and delivery notes

export const DELIVERY_NOTE_MAX = 200;

export const DELIVERY_POINT_TYPES = ["PACKSTATION", "POSTFILIALE"] as const;
export const deliveryPointTypeSchema = z.enum(DELIVERY_POINT_TYPES);
export type DeliveryPointType = z.infer<typeof deliveryPointTypeSchema>;
export const DELIVERY_POINT_LABEL: Record<DeliveryPointType, string> = {
  PACKSTATION: "Packstation",
  POSTFILIALE: "Postfiliale",
};

/**
 * Demo only: the points are made up and nothing is booked with DHL. Real DHL delivery
 * would also need the customer's Postnummer, which the demo deliberately doesn't ask for.
 * Germany and standard shipping only.
 */
export const deliveryPointSchema = z.object({
  type: deliveryPointTypeSchema,
  number: z
    .string()
    .trim()
    .regex(/^\d{3}$/, "Pick a Packstation or Postfiliale"),
});
export type DeliveryPoint = z.infer<typeof deliveryPointSchema>;

/**
 * Built on the server from the point, so the address can't disagree with it.
 */
export function pickupPointAddress(
  point: DeliveryPoint,
  address: Pick<Address, "fullName" | "postalCode" | "city">,
): Address {
  return {
    fullName: address.fullName,
    line1: `${DELIVERY_POINT_LABEL[point.type]} ${point.number}`,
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
    /** Null or omitted: bill to the shipping address. */
    billingAddress: deliverableAddressSchema.nullable().optional(),
    shippingMethod: shippingMethodSchema,
    /** Null or omitted: home delivery. */
    deliveryPoint: deliveryPointSchema.nullable().optional(),
    /** Home delivery only. */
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
  /** Before any promo code. */
  shippingCents: centsSchema,
  /** Promo codes only reduce shipping (fixed book prices). Defaulted for older APIs. */
  shippingDiscountCents: centsSchema.default(0),
  /** Included in the gross total, not added on top. */
  vatCents: centsSchema,
  totalCents: centsSchema,
  /** A means of payment, not a discount: the total and its VAT don't change. */
  giftCardCents: centsSchema.default(0),
});
export type OrderTotals = z.infer<typeof orderTotalsSchema>;

/**
 * The only VAT formula: prices are gross by law (DECISIONS D2/D6), so VAT is extracted,
 * never added. A test fails if another formula appears anywhere.
 */
export function vatFromGross(grossCents: number, rateBps: number = BOOK_VAT_RATE_BPS): number {
  if (!Number.isSafeInteger(grossCents) || grossCents < 0) {
    throw new RangeError(`Gross amount must be whole, non-negative cents: ${grossCents}`);
  }
  return Math.round((grossCents * rateBps) / (10_000 + rateBps));
}

/**
 * Shared by the checkout summary, the mock and the API. Shipping on books follows the
 * books' 7% rate, so VAT is taken from the whole total.
 */
export function orderTotals(
  subtotalCents: number,
  method: ShippingMethod,
  extras: { shippingDiscountCents?: number; giftCardCents?: number } = {},
): OrderTotals {
  const shippingCents = shippingCentsFor(subtotalCents, method);
  // Fixed book prices: a promo code can only reduce shipping.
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

export const amountDue = (totals: Pick<OrderTotals, "totalCents" | "giftCardCents">) =>
  totals.totalCents - totals.giftCardCents;

export const checkoutResponseSchema = z.object({
  orderId: idSchema,
  orderNumber: z.string().min(1),
  totals: orderTotalsSchema,
  clientSecret: z.string().min(1),
  /** Defaulted for older APIs. */
  paymentProvider: paymentProviderSchema.default("stripe"),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;

/**
 * Re-fetches a PENDING order's PaymentIntent for the retry page, which lacks checkout's
 * in-memory details.
 */
export const orderPaymentResponseSchema = checkoutResponseSchema.extend({
  email: emailSchema,
  /** Falls back to the shipping address. */
  billingAddress: addressSchema,
});
export type OrderPaymentResponse = z.infer<typeof orderPaymentResponseSchema>;

// Promo codes, gift cards, store credit at checkout

function paymentExtrasShape() {
  return {
    /** Codes don't combine. */
    promoCode: promoCodeInputSchema.optional(),
    /** Applied in this order. */
    giftCardCodes: z
      .array(giftCardCodeSchema)
      .max(GIFT_CARDS_PER_ORDER, `At most ${GIFT_CARDS_PER_ORDER} gift cards per order`)
      .optional(),
    /** Spends the account's wallet after the codes. */
    useStoreCredit: z.boolean().optional(),
  };
}

export const checkoutQuoteInputSchema = z.object({
  shippingMethod: shippingMethodSchema,
  ...paymentExtrasShape(),
});
export type CheckoutQuoteInput = z.input<typeof checkoutQuoteInputSchema>;

export const checkoutQuoteSchema = z.object({
  totals: orderTotalsSchema,
  amountDueCents: centsSchema,
  promo: z
    .object({ code: z.string(), description: z.string(), shippingDiscountCents: centsSchema })
    .nullable(),
  promoError: z.object({ code: z.string(), message: z.string() }).nullable(),
  giftCards: z.array(appliedGiftCardSchema),
  giftCardErrors: z.array(z.object({ code: z.string(), message: z.string() })),
  /** 0 for guests. */
  storeCreditCents: centsSchema,
});
export type CheckoutQuote = z.infer<typeof checkoutQuoteSchema>;
