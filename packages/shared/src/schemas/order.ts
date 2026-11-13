import { z } from "zod";

import { addressSchema } from "./address";
import { orderTotalsSchema, shippingMethodSchema } from "./checkout";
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
