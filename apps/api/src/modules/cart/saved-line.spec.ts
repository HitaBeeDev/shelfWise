import { priceSavedLine } from "./cart-line.js";

describe("priceSavedLine (save for later)", () => {
  const product = { priceCents: 1200, stock: 5, isActive: true };

  it("shows the current price, the old one if it changed, and the quantity it goes back with", () => {
    expect(priceSavedLine({ quantity: 2, seenPriceCents: 1200 }, product)).toEqual({
      quantity: 2,
      unitPriceCents: 1200,
      available: true,
      previousUnitPriceCents: null,
    });
    expect(priceSavedLine({ quantity: 9, seenPriceCents: 1000 }, product)).toEqual({
      quantity: 5,
      unitPriceCents: 1200,
      available: true,
      previousUnitPriceCents: 1000,
    });
  });

  it("sold out or withdrawn: not available, quantity kept", () => {
    expect(
      priceSavedLine({ quantity: 3, seenPriceCents: null }, { ...product, stock: 0 }),
    ).toMatchObject({
      quantity: 3,
      available: false,
    });
    expect(
      priceSavedLine({ quantity: 1, seenPriceCents: null }, { ...product, isActive: false })
        .available,
    ).toBe(false);
  });
});
