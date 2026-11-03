import { describe, expect, it } from "vitest";

import { niceScale } from "./RevenueChart";

describe("niceScale", () => {
  it("ends at or above the max on a 1/2/2.5/5 step", () => {
    expect(niceScale(437_50)).toEqual({ top: 600_00, ticks: [0, 200_00, 400_00, 600_00] });
    expect(niceScale(1_000_00)).toEqual({
      top: 1_000_00,
      ticks: [0, 250_00, 500_00, 750_00, 1_000_00],
    });
    expect(niceScale(12_34)).toEqual({ top: 15_00, ticks: [0, 5_00, 10_00, 15_00] });
  });

  it("never yields more than five steps", () => {
    for (const max of [1, 99, 1_01, 7_77, 123_45, 9_999_99, 54_321_00]) {
      const { top, ticks } = niceScale(max);
      expect(top).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(6);
      expect(ticks.at(-1)).toBe(top);
    }
  });

  it("draws a placeholder axis when nothing sold", () => {
    expect(niceScale(0).ticks).toEqual([0, 50_00, 100_00]);
  });
});
