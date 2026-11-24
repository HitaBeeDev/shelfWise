import { z } from "zod";

import { addressSchema } from "./address";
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
  trackingNumber: z.string().nullable(),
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

export const orderListQuerySchema = pageQuerySchema;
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
