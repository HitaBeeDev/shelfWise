import { orderNumberSchema } from "@shelfwise/shared";

import { type CheckoutCartLine, checkoutLines } from "./checkout-lines.js";
import { formatOrderNumber } from "./order-number.js";

const product = (over: Partial<CheckoutCartLine["product"]> = {}) => ({
  id: "p1",
  title: "Frostnacht",
  authorNames: "A. Author",
  format: "PAPERBACK" as const,
  isbn: "9780000000001",
  priceCents: 1299,
  stock: 5,
  isActive: true,
  ...over,
});

const noGift = { isGift: false, giftMessage: null };

describe("checkoutLines", () => {
  it("prices every line from the product now and freezes a snapshot with 7% VAT", () => {
    const result = checkoutLines([
      { quantity: 2, ...noGift, product: product() },
      {
        quantity: 1,
        ...noGift,
        product: product({ id: "p2", title: "Eisherz", priceCents: 2400 }),
      },
    ]);
    expect(result).toEqual({
      ok: true,
      subtotalCents: 2 * 1299 + 2400,
      items: [
        {
          productId: "p1",
          title: "Frostnacht",
          authorNames: "A. Author",
          format: "PAPERBACK",
          isbn: "9780000000001",
          unitPriceCents: 1299,
          quantity: 2,
          vatRateBps: 700,
          isGift: false,
          giftMessage: null,
        },
        expect.objectContaining({ productId: "p2", unitPriceCents: 2400, quantity: 1 }),
      ],
    });
  });

  it("copies the gift options to the order line, never a message without a gift", () => {
    const result = checkoutLines([
      { quantity: 1, isGift: true, giftMessage: "Happy birthday!", product: product() },
      { quantity: 1, isGift: true, giftMessage: null, product: product({ id: "p2" }) },
      { quantity: 1, isGift: false, giftMessage: "stale", product: product({ id: "p3" }) },
    ]);
    expect(result.ok && result.items.map((i) => [i.isGift, i.giftMessage])).toEqual([
      [true, "Happy birthday!"],
      [true, null],
      [false, null],
    ]);
    // Wrapping is free: the subtotal is the books alone.
    expect(result.ok && result.subtotalCents).toBe(3 * 1299);
  });

  it("refuses an empty cart", () => {
    expect(checkoutLines([])).toEqual({ ok: false, problem: "EMPTY" });
  });

  it("names the sold-out and deactivated books", () => {
    expect(
      checkoutLines([
        { quantity: 1, ...noGift, product: product() },
        { quantity: 1, ...noGift, product: product({ title: "Gone", stock: 0 }) },
        { quantity: 1, ...noGift, product: product({ title: "Off", isActive: false }) },
      ]),
    ).toEqual({ ok: false, problem: "SOLD_OUT", titles: ["Gone", "Off"] });
  });

  it("names the books with fewer copies left than ordered", () => {
    expect(checkoutLines([{ quantity: 6, ...noGift, product: product({ stock: 5 }) }])).toEqual({
      ok: false,
      problem: "NOT_ENOUGH_STOCK",
      titles: ["Frostnacht"],
    });
  });
});

describe("formatOrderNumber", () => {
  it("is SW-<year>-<6 digits>, valid for the contract", () => {
    const number = formatOrderNumber(123, new Date("2026-11-12T10:00:00Z"));
    expect(number).toBe("SW-2026-000123");
    expect(orderNumberSchema.safeParse(number).success).toBe(true);
  });

  it("uses the year in Berlin: 00:30 on 1 January is already the new year", () => {
    expect(formatOrderNumber(1, new Date("2026-12-31T23:30:00Z"))).toBe("SW-2027-000001");
  });

  it("refuses a counter that doesn't fit six digits", () => {
    expect(() => formatOrderNumber(0, new Date())).toThrow(RangeError);
    expect(() => formatOrderNumber(1_000_000, new Date())).toThrow(RangeError);
  });
});
