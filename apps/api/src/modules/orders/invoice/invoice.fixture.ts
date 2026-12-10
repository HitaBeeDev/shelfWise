import type { Order } from "@shelfwise/shared";

/** A paid order with a shipping discount and a gift card. */
export const order: Order = {
  id: "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
  number: "SW-2026-000042",
  status: "PAID",
  cancelReason: null,
  email: "ada@example.com",
  items: [
    {
      id: "i1",
      productId: null,
      productSlug: null,
      title: "Die Verwandlung (Schöne Ausgabe)",
      authorNames: "Franz Kafka",
      format: "HARDCOVER",
      isbn: "9783150000001",
      coverId: null,
      quantity: 2,
      unitPriceCents: 1200,
      lineTotalCents: 2400,
      vatRateBps: 700,
      gift: null,
    },
  ],
  totals: {
    subtotalCents: 2400,
    shippingCents: 795,
    shippingDiscountCents: 398,
    vatCents: 183,
    totalCents: 2797,
    giftCardCents: 1000,
  },
  currency: "EUR",
  shippingAddress: {
    fullName: "Ada Lovelace",
    line1: "Torstraße 1",
    postalCode: "10119",
    city: "Berlin",
    country: "DE",
  },
  billingAddress: null,
  deliveryPoint: null,
  deliveryNote: null,
  shippingMethod: "EXPRESS",
  promoCode: "EXPRESS50",
  payment: { method: "paypal", label: "PayPal" },
  trackingNumber: null,
  shipments: [],
  cancelledLines: [],
  history: [
    { status: "PENDING", at: "2026-11-24T10:00:00.000Z" },
    { status: "PAID", at: "2026-11-24T10:01:00.000Z" },
  ],
  createdAt: "2026-11-24T10:00:00.000Z",
};

/** The text a reader would extract (our streams are uncompressed, WinAnsi). */
