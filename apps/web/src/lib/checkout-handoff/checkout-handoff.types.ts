import type { GiftOptions, ShippingMethod } from "@shelfwise/shared";

export interface GuestDetails {
  email: string;
  name: string;
}

/*
 * Order snapshot for the confirmation page. GET /orders/:number/status returns no personal
 * data, and guests can't read the full order, so checkout keeps what it just showed.
 */

export interface OrderSnapshot {
  email: string;
  items: {
    title: string;
    format: "PAPERBACK" | "HARDCOVER";
    quantity: number;
    lineTotalCents: number;
    /** Optional: snapshots stored before gift options existed have none. */
    gift?: GiftOptions | null;
  }[];
  totals: { subtotalCents: number; shippingCents: number; vatCents: number; totalCents: number };
  /** Optional: snapshots stored before the "what happens next" timeline have none. */
  shippingMethod?: ShippingMethod;
}
