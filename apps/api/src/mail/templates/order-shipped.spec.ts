import type { Order } from "@shelfwise/shared";

import { renderOrderShipped } from "./order-shipped.js";

const order: Order & { trackingNumber: string } = {
  id: "0190a000-0000-7000-8000-000000000001",
  number: "SW-2026-000123",
  status: "SHIPPED",
  cancelReason: null,
  email: "reader@example.test",
  items: [
    {
      id: "0190a000-0000-7000-8000-000000000011",
      productId: null,
      productSlug: null,
      title: "Kafka am Strand",
      authorNames: "Haruki Murakami",
      format: "HARDCOVER",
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
    line2: "Hinterhaus",
    postalCode: "10119",
    city: "Berlin",
    country: "DE",
  },
  billingAddress: null,
  deliveryPoint: null,
  deliveryNote: null,
  shippingMethod: "EXPRESS",
  promoCode: null,
  payment: null,
  trackingNumber: "00340434161094042557",
  shipments: [],
  cancelledLines: [],
  history: [],
  createdAt: "2026-11-13T12:00:00.000Z",
};
const shopUrl = "https://shelfwise.example";
const plain = (s: string) => s.replaceAll("<!-- -->", "");

/** ★ The shipping update email (CHECKLIST 15). */
describe("order shipped email", () => {
  it("gives the tracking number, what's in the parcel and where it goes", async () => {
    const { subject, html, text } = await renderOrderShipped({ order, orderUrl: null, shopUrl });
    expect(subject).toBe("Your Shelfwise order SW-2026-000123 is on its way");
    for (const part of [plain(html), plain(text)]) {
      expect(part).toContain("00340434161094042557");
      expect(part).toContain("2 × Kafka am Strand (Hardcover)");
      expect(part).toContain("Hinterhaus");
      expect(part).toContain("10119 Berlin");
    }
  });

  it("shows no prices (the confirmation has them) and guesses no carrier link", async () => {
    const { html, text } = await renderOrderShipped({ order, orderUrl: null, shopUrl });
    expect(text).not.toContain("€");
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    // The shop and its withdrawal page, no carrier.
    expect(links).toEqual([`${shopUrl}/widerruf`, shopUrl]);
  });

  it("links a signed-in customer to their order page", async () => {
    const url = `${shopUrl}/account/orders/SW-2026-000123`;
    const { html } = await renderOrderShipped({ order, orderUrl: url, shopUrl });
    expect(html).toContain(`href="${url}"`);
  });

  it("links the right of withdrawal (CHECKLIST 25.9)", async () => {
    const { html } = await renderOrderShipped({ order, orderUrl: null, shopUrl });
    expect(html).toContain(`${shopUrl}/widerruf`);
  });
});
