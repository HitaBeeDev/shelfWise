import { z } from "zod";

import { addressSchema } from "./address";
import { cancelledLineSchema, shipmentSchema } from "./after-sales";
import { giftOptionsSchema } from "./cart";
import { deliveryPointSchema, orderTotalsSchema, shippingMethodSchema } from "./checkout";
import {
  bookFormatSchema,
  centsSchema,
  emailSchema,
  idSchema,
  isbn13Schema,
  orderNumberSchema,
  pageQuerySchema,
  paginatedSchema,
  slugSchema,
  timestampSchema,
} from "./common";
import { orderPaymentSchema } from "./payment";

/**
 * AUTHORIZED means the card is authorised and stock reserved, but the payment isn't
 * captured yet.
 */
export const orderStatusSchema = z.enum([
  "PENDING",
  "AUTHORIZED",
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
  "REFUNDED",
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

/**
 * The server checks every status write against this table with `canTransition()`.
 *
 * - PENDING: authorised (webhook), cancelled (sold out at authorisation, payment cancelled,
 *   admin), or expired after 24 h.
 * - AUTHORIZED: captured → PAID, or cancelled (payment cancelled, admin): stock goes back.
 * - PAID → FULFILLED → SHIPPED → DELIVERED: the admin's fulfilment steps.
 * - Any captured status → REFUNDED (full refund; the admin's "cancel" of a paid order).
 * - CANCELLED, EXPIRED, REFUNDED: final.
 */
export const ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  PENDING: ["AUTHORIZED", "CANCELLED", "EXPIRED"],
  AUTHORIZED: ["PAID", "CANCELLED"],
  PAID: ["FULFILLED", "REFUNDED"],
  FULFILLED: ["SHIPPED", "REFUNDED"],
  SHIPPED: ["DELIVERED", "REFUNDED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  EXPIRED: [],
  REFUNDED: [],
};

/** Staying put is not a transition. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export const cancelReasonSchema = z.enum([
  "OUT_OF_STOCK",
  "PAYMENT_FAILED",
  "CUSTOMER_REQUEST",
  "ADMIN",
]);
export type CancelReason = z.infer<typeof cancelReasonSchema>;

/**
 * Snapshot at purchase time, so later book edits never rewrite order history. `productId`
 * and `productSlug` are null once the edition is deleted.
 */
export const orderItemSchema = z.object({
  id: idSchema,
  productId: idSchema.nullable(),
  productSlug: slugSchema.nullable(),
  title: z.string(),
  authorNames: z.string(),
  format: bookFormatSchema,
  isbn: isbn13Schema,
  coverId: z.number().int().nullable(),
  quantity: z.number().int().positive(),
  unitPriceCents: centsSchema,
  lineTotalCents: centsSchema,
  /** 700 = 7% (DECISIONS D6). */
  vatRateBps: z.number().int().nonnegative(),
  gift: giftOptionsSchema.nullable(),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const orderStatusEventSchema = z.object({
  status: orderStatusSchema,
  at: timestampSchema,
});

export const orderSchema = z.object({
  id: idSchema,
  number: orderNumberSchema,
  status: orderStatusSchema,
  cancelReason: cancelReasonSchema.nullable(),
  email: emailSchema,
  items: z.array(orderItemSchema),
  totals: orderTotalsSchema,
  currency: z.literal("EUR"),
  shippingAddress: addressSchema,
  /** Null bills the shipping address. Defaulted so a newer website still reads older APIs. */
  billingAddress: addressSchema.nullable().default(null),
  /** Null means home delivery. Defaulted for older APIs. */
  deliveryPoint: deliveryPointSchema.nullable().default(null),
  deliveryNote: z.string().nullable().default(null),
  shippingMethod: shippingMethodSchema,
  promoCode: z.string().nullable().default(null),
  /** Null before payment and for Stripe payments. */
  payment: orderPaymentSchema.nullable().default(null),
  trackingNumber: z.string().nullable(),
  /** Several when the order ships split. */
  shipments: z.array(shipmentSchema).default([]),
  /** Cancelled by the customer before payment was taken. */
  cancelledLines: z.array(cancelledLineSchema).default([]),
  /** Oldest first. */
  history: z.array(orderStatusEventSchema),
  createdAt: timestampSchema,
});
export type Order = z.infer<typeof orderSchema>;

export const orderSummarySchema = orderSchema
  .pick({ id: true, number: true, status: true, email: true, createdAt: true })
  .extend({
    totalCents: centsSchema,
    itemCount: z.number().int().positive(),
  });
export type OrderSummary = z.infer<typeof orderSummarySchema>;

/** Copies, not lines, like the cart's count. */
export function orderItemCount(items: readonly { quantity: number }[]): number {
  return items.reduce((n, item) => n + item.quantity, 0);
}

/**
 * Same rules the API uses for its lists. The admin feed uses it to drop a freshly loaded
 * order into cached list pages.
 */
export function orderSummaryOf(order: Order): OrderSummary {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    email: order.email,
    createdAt: order.createdAt,
    totalCents: order.totals.totalCents,
    itemCount: orderItemCount(order.items),
  };
}

/**
 * Dates are Berlin days, inclusive.
 */
export const orderListQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
  status: orderStatusSchema.optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type OrderListQueryInput = z.input<typeof orderListQuerySchema>;
export const orderListResponseSchema = paginatedSchema(orderSummarySchema);
export type OrderListResponse = z.infer<typeof orderListResponseSchema>;

/**
 * Polled by the confirmation page. Open to the order's guest session, so it carries no
 * personal data.
 */
export const orderStatusResponseSchema = orderSchema.pick({
  number: true,
  status: true,
  cancelReason: true,
});
export type OrderStatusResponse = z.infer<typeof orderStatusResponseSchema>;

/**
 * Statuses where money was taken. A refunded order keeps its invoice; a real shop would add
 * a cancellation invoice (Stornorechnung).
 */
export const INVOICE_STATUSES: readonly OrderStatus[] = [
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "REFUNDED",
];
export const hasInvoice = (status: OrderStatus) => INVOICE_STATUSES.includes(status);

/** The token is the signed link from the email, so guests can open their invoice. */
export const invoiceQuerySchema = z.object({ token: z.string().max(200).optional() });

/** One invoice per order: "SW-2026-000123" → "RE-2026-000123". */
export const invoiceNumberFor = (orderNumber: string) => orderNumber.replace(/^SW-/, "RE-");
