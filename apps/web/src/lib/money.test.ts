import { orderTotals, shippingCentsFor, vatFromGross } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

describe("money rules (shared by API, mock and checkout)", () => {
  it("extracts the 7% VAT contained in a gross price, rounded to the cent", () => {
    expect(vatFromGross(1499)).toBe(98); // 14,99 € → 0,98 €
    expect(vatFromGross(1070)).toBe(70); // exactly 7%
    expect(vatFromGross(0)).toBe(0);
    expect(vatFromGross(1)).toBe(0);
  });

  it("charges standard shipping below 25 €, free from 25 €; express always", () => {
    expect(shippingCentsFor(2499, "STANDARD")).toBe(395);
    expect(shippingCentsFor(2500, "STANDARD")).toBe(0);
    expect(shippingCentsFor(9999, "EXPRESS")).toBe(795);
  });

  it("totals add shipping and show VAT from the whole gross total, never on top", () => {
    expect(orderTotals(1400, "STANDARD")).toEqual({
      subtotalCents: 1400,
      shippingCents: 395,
      vatCents: vatFromGross(1795),
      totalCents: 1795,
    });
    const free = orderTotals(3000, "STANDARD");
    expect(free.totalCents).toBe(3000);
    expect(free.vatCents).toBe(196);
  });
});
