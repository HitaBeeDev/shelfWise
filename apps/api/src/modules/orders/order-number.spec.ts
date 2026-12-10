import { orderNumberSchema } from "@shelfwise/shared";

import { formatOrderNumber } from "./order-number.js";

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
