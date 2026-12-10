import { priceLine } from "./cart-line.js";

const product = { priceCents: 1299, stock: 10, isActive: true };
const line = { quantity: 2, seenPriceCents: 1299, quantityReduced: false };

describe("priceLine", () => {
  it("prices from the product, never from anything stored", () => {
    expect(priceLine({ ...line, seenPriceCents: 1 }, product)).toMatchObject({
      unitPriceCents: 1299,
      lineTotalCents: 2598,
    });
  });

  it("has no notice when nothing changed", () => {
    expect(priceLine(line, product)).toEqual({
      quantity: 2,
      unitPriceCents: 1299,
      lineTotalCents: 2598,
      notice: null,
      previousUnitPriceCents: null,
      store: null,
    });
  });

  it("flags a sold-out or deactivated book and doesn't charge it", () => {
    for (const p of [
      { ...product, stock: 0 },
      { ...product, isActive: false },
    ]) {
      expect(priceLine(line, p)).toMatchObject({
        quantity: 2,
        lineTotalCents: 0,
        notice: "OUT_OF_STOCK",
        store: null,
      });
    }
  });

  it("lowers a quantity above the stock, stores it, and keeps the warning", () => {
    expect(priceLine({ ...line, quantity: 5 }, { ...product, stock: 3 })).toMatchObject({
      quantity: 3,
      lineTotalCents: 3 * 1299,
      notice: "QUANTITY_REDUCED",
      store: { quantity: 3, quantityReduced: true },
    });
    // Next read: already lowered, the warning stays until the shopper changes the line.
    expect(
      priceLine({ ...line, quantity: 3, quantityReduced: true }, { ...product, stock: 3 }),
    ).toMatchObject({ quantity: 3, notice: "QUANTITY_REDUCED", store: null });
  });

  it("shows the old price when it changed since the shopper last saw it", () => {
    expect(priceLine({ ...line, seenPriceCents: 1199 }, product)).toMatchObject({
      notice: "PRICE_CHANGED",
      previousUnitPriceCents: 1199,
      lineTotalCents: 2598,
    });
    expect(priceLine({ ...line, seenPriceCents: null }, product).notice).toBeNull(); // unknown
  });

  it("puts the stock warning before the price warning", () => {
    expect(
      priceLine(
        { quantity: 5, seenPriceCents: 1199, quantityReduced: false },
        { ...product, stock: 3 },
      ).notice,
    ).toBe("QUANTITY_REDUCED");
  });
});
