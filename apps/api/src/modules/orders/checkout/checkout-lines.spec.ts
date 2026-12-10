import { type CheckoutCartLine, checkoutLines } from "./checkout-lines.js";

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
