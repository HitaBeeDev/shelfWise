import type { Order } from "@shelfwise/shared";

const NBSP = String.fromCharCode(0xa0);

export const order: Order = {
  id: "0190a000-0000-7000-8000-000000000001",
  number: "SW-2026-000123",
  status: "PAID",
  cancelReason: null,
  email: "reader@example.test",
  items: [
    {
      id: "0190a000-0000-7000-8000-000000000011",
      productId: "0190a000-0000-7000-8000-000000000021",
      productSlug: "kafka-am-strand",
      title: "Kafka am Strand <deluxe>",
      authorNames: "Haruki Murakami",
      format: "PAPERBACK",
      isbn: "9780000000002",
      coverId: null,
      quantity: 2,
      unitPriceCents: 1299,
      lineTotalCents: 2598,
      vatRateBps: 700,
      gift: null,
    },
  ],
  totals: {
    subtotalCents: 2598,
    shippingCents: 395,
    shippingDiscountCents: 0,
    vatCents: 196,
    totalCents: 2993,
    giftCardCents: 0,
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
  shippingMethod: "STANDARD",
  promoCode: null,
  payment: null,
  trackingNumber: null,
  shipments: [],
  cancelledLines: [],
  history: [],
  createdAt: "2026-11-13T12:00:00.000Z",
};
export const shopUrl = "https://shelfwise.example";
export const plain = (s: string) => s.replaceAll(NBSP, " ").replaceAll("<!-- -->", "");
