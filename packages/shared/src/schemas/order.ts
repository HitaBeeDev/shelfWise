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
 * PENDING → AUTHORIZED → PAID → FULFILLED → SHIPPED → DELIVERED, plus CANCELLED, EXPIRED,
 * REFUNDED. AUTHORIZED = card authorised and stock reserved, payment not yet captured.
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
 * ★ Every move an order's status may make (CHECKLIST 14.4), the one table the server
 * checks with `canTransition()` before any status write. Anything not listed is illegal.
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

/** May an order go from `from` to `to`? Staying put is not a transition (pure). */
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
 * Snapshot at purchase time: later edits to the book never rewrite order history.
 * `productSlug` may point to a book that has since been deactivated; `productId` and
 * `productSlug` are null when the edition was deleted (the snapshot stays complete).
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
  /** Gift-wrapped (and the card's message), copied from the cart line. Null: not a gift. */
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
  /**
   * Billing address when it differs from the shipping one (CHECKLIST 25.7); null: bill to
   * the shipping address. Defaults to null so a website ahead of the API still reads orders.
   */
  billingAddress: addressSchema.nullable().default(null),
  /** Packstation / Postfiliale (CHECKLIST 25.7); null: home delivery. Default for older APIs. */
  deliveryPoint: deliveryPointSchema.nullable().default(null),
  /** The customer's note for the driver; null when none. */
  deliveryNote: z.string().nullable().default(null),
  shippingMethod: shippingMethodSchema,
  /** The promo code used (shipping only, CHECKLIST 25.8); null when none. */
  promoCode: z.string().nullable().default(null),
  /** How it was paid ("Visa •••• 4242", "PayPal", …); null before payment or with Stripe. */
  payment: orderPaymentSchema.nullable().default(null),
  trackingNumber: z.string().nullable(),
  /** Parcels, with the (simulated) carrier's tracking (CHECKLIST 25.9); several when split. */
  shipments: z.array(shipmentSchema).default([]),
  /** Lines the customer cancelled before payment was taken (25.9). */
  cancelledLines: z.array(cancelledLineSchema).default([]),
  /** Oldest first: drives the status timeline on the order page. */
  history: z.array(orderStatusEventSchema),
  createdAt: timestampSchema,
});
export type Order = z.infer<typeof orderSchema>;

/** A row in "My orders" and the admin table. */
export const orderSummarySchema = orderSchema
  .pick({ id: true, number: true, status: true, email: true, createdAt: true })
  .extend({
    totalCents: centsSchema,
    itemCount: z.number().int().positive(),
  });
export type OrderSummary = z.infer<typeof orderSummarySchema>;

/** A summary's `itemCount`: copies, not lines (2 × the same book = 2), like the cart's. */
export function orderItemCount(items: readonly { quantity: number }[]): number {
  return items.reduce((n, item) => n + item.quantity, 0);
}

/**
 * The summary row of a full order, by the same rules the API uses for its lists (CHECKLIST
 * 18: one place for the shape, both sides). The admin feed uses it to put an order it
 * just loaded into cached list pages.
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
 * "My orders" (CHECKLIST 25.9): search by book title or order number, filter by status and
 * order date (Berlin days, inclusive).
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
 * `GET /orders/:number/status`: what the confirmation page polls. Public for the order's
 * own guest session, so it returns no personal data.
 */
export const orderStatusResponseSchema = orderSchema.pick({
  number: true,
  status: true,
  cancelReason: true,
});
export type OrderStatusResponse = z.infer<typeof orderStatusResponseSchema>;

/**
 * ★ Statuses with an invoice (CHECKLIST 25.8): the money was taken. A refunded order keeps
 * its invoice (a real shop adds a cancellation invoice, Stornorechnung).
 */
export const INVOICE_STATUSES: readonly OrderStatus[] = [
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
  "REFUNDED",
];
export const hasInvoice = (status: OrderStatus) => INVOICE_STATUSES.includes(status);

/** `GET /orders/:number/invoice`: the signed link from the email, for guests. */
export const invoiceQuerySchema = z.object({ token: z.string().max(200).optional() });

/** "SW-2026-000123" → "RE-2026-000123": one invoice per order, numbered like it. */
export const invoiceNumberFor = (orderNumber: string) => orderNumber.replace(/^SW-/, "RE-");
