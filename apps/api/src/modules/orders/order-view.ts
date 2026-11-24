import {
  addressSchema,
  deliveryEstimate,
  deliveryPointSchema,
  type Order,
  orderItemCount,
  type OrderStatus,
  type OrderSummary,
  paymentMethodSchema,
  type Shipment,
  simulateTracking,
} from "@shelfwise/shared";

/** Carrier hours per real hour for the simulated carrier (CHECKLIST 25.9); 60 = demo speed. */
export const CARRIER_SPEED = Number(process.env.DEMO_CARRIER_SPEED ?? 60);

export interface ShipmentRow {
  id: string;
  carrier: string;
  trackingNumber: string;
  shippedAt: Date;
  items: unknown;
}

/**
 * A parcel as the order page shows it (pure): its lines, the estimate from the shared
 * dispatch rules, and the simulated carrier's events up to `now`.
 */
export function toShipment(
  row: ShipmentRow,
  order: { shippingMethod: Order["shippingMethod"]; items: { id: string; title: string }[] },
  now: Date = new Date(),
): Shipment {
  const events = simulateTracking({
    trackingNumber: row.trackingNumber,
    shippedAt: row.shippedAt,
    now,
    speed: CARRIER_SPEED,
  });
  const estimate = deliveryEstimate(row.shippedAt, order.shippingMethod);
  const lines = (row.items as { orderItemId: string; quantity: number }[]) ?? [];
  return {
    id: row.id,
    carrier: row.carrier,
    trackingNumber: row.trackingNumber,
    shippedAt: row.shippedAt.toISOString(),
    estimatedDelivery: { earliest: estimate.earliest, latest: estimate.latest },
    status: events.at(-1)?.kind ?? "LABEL_CREATED",
    items: lines.map((l) => ({
      title: order.items.find((i) => i.id === l.orderItemId)?.title ?? "A book",
      quantity: l.quantity,
    })),
    events,
  };
}

/** An order row as the order routes read it (see `ORDER_SELECT` in orders.service). */
export interface OrderRow {
  id: string;
  number: string;
  status: OrderStatus;
  cancelReason: Order["cancelReason"];
  email: string;
  subtotalCents: number;
  shippingCents: number;
  shippingDiscountCents: number;
  vatCents: number;
  totalCents: number;
  giftCardCents: number;
  promoCode: string | null;
  paymentMethod: string | null;
  paymentLabel: string | null;
  shipments?: ShipmentRow[];
  cancelledLines?: { title: string; quantity: number; lineTotalCents: number; at: Date }[];
  shippingAddress: unknown;
  billingAddress: unknown;
  deliveryPoint: unknown;
  deliveryNote: string | null;
  shippingMethod: Order["shippingMethod"];
  authorizedAt: Date | null;
  trackingNumber: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** Recorded by checkout and `transitionOrder()`, oldest first. */
  statusEvents: { status: OrderStatus; at: Date }[];
  items: {
    id: string;
    productId: string | null;
    title: string;
    authorNames: string;
    format: Order["items"][number]["format"];
    isbn: string;
    unitPriceCents: number;
    quantity: number;
    vatRateBps: number;
    isGift: boolean;
    giftMessage: string | null;
    product: { slug: string; coverId: number | null } | null;
  }[];
}

/**
 * The status timeline, oldest first (pure): the recorded events (`order_status_events`,
 * written with every change). Orders placed before that table existed have none; for
 * them it is derived from the timestamps they have: placed (`createdAt`), authorised
 * (`authorizedAt`), and the current status as of the last change (`updatedAt`).
 */
export function orderHistory(
  order: Pick<OrderRow, "status" | "createdAt" | "authorizedAt" | "updatedAt"> & {
    statusEvents?: OrderRow["statusEvents"];
  },
): Order["history"] {
  if (order.statusEvents?.length) {
    return order.statusEvents.map((e) => ({ status: e.status, at: e.at.toISOString() }));
  }
  const history: Order["history"] = [{ status: "PENDING", at: order.createdAt.toISOString() }];
  if (order.authorizedAt) {
    history.push({ status: "AUTHORIZED", at: order.authorizedAt.toISOString() });
  }
  if (order.status !== "PENDING" && order.status !== "AUTHORIZED") {
    history.push({ status: order.status, at: order.updatedAt.toISOString() });
  }
  return history;
}

/** The full order, the contract's `Order` (pure). */
/** How it was paid (demo provider); null before payment or when Stripe took it. */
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
      // A deleted edition: the snapshot stays, the link to the book doesn't.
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
    // Validated with the same schema at checkout; a row that no longer fits is a bug → 500.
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

/** A row of "My orders" (pure). `itemCount` by the shared rule (`orderItemCount`). */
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
