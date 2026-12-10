import {
  addressSchema,
  deliveryPointSchema,
  type Order,
  orderItemCount,
  type OrderSummary,
  paymentMethodSchema,
} from "@shelfwise/shared";

import { orderHistory } from "./order-history.js";
import type { OrderRow } from "./order-row.js";
import { toShipment } from "./shipment-view.js";

/** Null before payment and for Stripe payments. */
function orderPayment(row: Pick<OrderRow, "paymentMethod" | "paymentLabel">): Order["payment"] {
  const method = paymentMethodSchema.safeParse(row.paymentMethod);
  return method.success && row.paymentLabel
    ? { method: method.data, label: row.paymentLabel }
    : null;
}

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    cancelReason: row.cancelReason,
    email: row.email,
    items: row.items.map((item) => ({
      id: item.id,
      // For a deleted edition the snapshot stays but the link doesn't.
      productId: item.product ? item.productId : null,
      productSlug: item.product?.slug ?? null,
      title: item.title,
      authorNames: item.authorNames,
      format: item.format,
      isbn: item.isbn,
      coverId: item.product?.coverId ?? null,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.unitPriceCents * item.quantity,
      vatRateBps: item.vatRateBps,
      gift: item.isGift ? { message: item.giftMessage } : null,
    })),
    totals: {
      subtotalCents: row.subtotalCents,
      shippingCents: row.shippingCents,
      shippingDiscountCents: row.shippingDiscountCents,
      vatCents: row.vatCents,
      totalCents: row.totalCents,
      giftCardCents: row.giftCardCents,
    },
    currency: "EUR",
    // Validated at checkout, so a row that no longer fits is a bug.
    shippingAddress: addressSchema.parse(row.shippingAddress),
    billingAddress: row.billingAddress === null ? null : addressSchema.parse(row.billingAddress),
    deliveryPoint: row.deliveryPoint === null ? null : deliveryPointSchema.parse(row.deliveryPoint),
    deliveryNote: row.deliveryNote,
    shippingMethod: row.shippingMethod,
    promoCode: row.promoCode,
    payment: orderPayment(row),
    trackingNumber: row.trackingNumber,
    shipments: (row.shipments ?? []).map((s) => toShipment(s, row)),
    cancelledLines: (row.cancelledLines ?? []).map((c) => ({
      title: c.title,
      quantity: c.quantity,
      lineTotalCents: c.lineTotalCents,
      at: c.at.toISOString(),
    })),
    history: orderHistory(row),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toOrderSummary(
  row: Pick<OrderRow, "id" | "number" | "status" | "email" | "totalCents" | "createdAt"> & {
    items: { quantity: number }[];
  },
): OrderSummary {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    email: row.email,
    createdAt: row.createdAt.toISOString(),
    totalCents: row.totalCents,
    itemCount: orderItemCount(row.items),
  };
}
