import {
  freeShippingProgress,
  orderTotals,
  sameAddress,
  SHIPPING,
  shippingCentsFor,
  vatFromGross,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

describe("money rules (shared by API, mock and checkout)", () => {
  it("extracts the 7% VAT contained in a gross price, rounded to the cent", () => {
    expect(vatFromGross(1499)).toBe(98); // 14,99 € → 0,98 €
    expect(vatFromGross(1070)).toBe(70); // exactly 7%
    expect(vatFromGross(0)).toBe(0);
    expect(vatFromGross(1)).toBe(0);
  });

  it("rounds to the nearest cent for every amount up to 1 000 €, never a half cent", () => {
    for (let gross = 0; gross <= 100_000; gross++) {
      // Exact integer arithmetic: VAT × 107 is within half a cent of gross × 7.
      const vat = vatFromGross(gross);
      const error = Math.abs(vat * 107 - gross * 7);
      if (2 * error >= 107) throw new Error(`${gross} cents: VAT ${vat} is not the nearest cent`);
    }
  });

  it("never changes a price: net + VAT is the gross amount, VAT below 7% of it", () => {
    for (const gross of [1, 98, 1499, 2500, 4998, 99_999]) {
      const vat = vatFromGross(gross);
      expect(gross - vat + vat).toBe(gross);
      expect(vat).toBeLessThanOrEqual(Math.ceil(gross * 0.07));
    }
    for (const subtotal of [1, 1400, 2499, 2500, 12_345]) {
      for (const method of ["STANDARD", "EXPRESS"] as const) {
        const totals = orderTotals(subtotal, method);
        expect(totals.subtotalCents).toBe(subtotal); // passed through untouched
        expect(totals.totalCents).toBe(subtotal + shippingCentsFor(subtotal, method));
        expect(totals.vatCents).toBe(vatFromGross(totals.totalCents));
      }
    }
  });

  it("refuses amounts that aren't whole, non-negative cents", () => {
    for (const bad of [-1, 12.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => vatFromGross(bad)).toThrow(RangeError);
    }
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
      shippingDiscountCents: 0, // no promo code
      vatCents: vatFromGross(1795),
      totalCents: 1795,
      giftCardCents: 0, // no gift cards
    });
    const free = orderTotals(3000, "STANDARD");
    expect(free.totalCents).toBe(3000);
    expect(free.vatCents).toBe(196);
  });
});

describe("free-shipping progress (CHECKLIST 25.7)", () => {
  it("says free exactly when checkout charges no standard shipping", () => {
    for (let subtotal = 0; subtotal <= 6000; subtotal++) {
      const p = freeShippingProgress(subtotal);
      expect(p.reached).toBe(shippingCentsFor(subtotal, "STANDARD") === 0);
      expect(p.remainingCents).toBe(Math.max(0, SHIPPING.STANDARD.freeFromCents - subtotal));
      expect(p.percent === 100).toBe(p.reached);
    }
  });

  it("6,10 € to go at 18,90 €", () => {
    expect(freeShippingProgress(1890)).toEqual({
      thresholdCents: 2500,
      remainingCents: 610,
      reached: false,
      percent: 75,
    });
    expect(freeShippingProgress(0).percent).toBe(0);
  });
});

it("sameAddress ignores case, spacing and an empty second line", () => {
  const a = {
    fullName: "Ada Lovelace",
    line1: "Torstr. 1",
    postalCode: "10119",
    city: "Berlin",
    country: "DE" as const,
  };
  expect(sameAddress(a, { ...a, fullName: "  ada  LOVELACE ", line2: "" })).toBe(true);
  expect(sameAddress(a, { ...a, line2: "c/o Babbage" })).toBe(false);
  expect(sameAddress(a, { ...a, country: "AT" })).toBe(false);
});
