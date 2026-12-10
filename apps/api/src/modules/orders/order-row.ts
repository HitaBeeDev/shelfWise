import type { Order, OrderStatus } from "@shelfwise/shared";

import type { ShipmentRow } from "./shipment-view.js";

/** See `ORDER_SELECT` in order-select.ts. */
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
  /** Oldest first. */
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
