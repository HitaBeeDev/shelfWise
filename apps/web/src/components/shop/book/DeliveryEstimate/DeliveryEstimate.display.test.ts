import { deliveryEstimate, SHIPPING } from "@shelfwise/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { deliveryLines } from "./delivery-lines";
import { DeliveryEstimate } from "./DeliveryEstimate";
import { berlin } from "./DeliveryEstimate.fixtures";
import { formatDayRange } from "./format-day-range";

describe("estimated delivery date (CHECKLIST 25.1)", () => {
  it("uses Berlin's clock whatever the visitor's, summer time included", () => {
    // 23:30 UTC Monday is already Tuesday 00:30 in Berlin
    expect(deliveryEstimate(new Date("2026-11-16T23:30:00Z"), "EXPRESS").dispatchDate).toBe(
      "2026-11-17",
    );
    // 12:30 UTC in July is 14:30 in Berlin: past the cutoff
    expect(deliveryEstimate(new Date("2026-07-15T12:30:00Z"), "STANDARD").dispatchToday).toBe(
      false,
    );
    expect(deliveryEstimate(berlin("2026-07-15T13:30", "+02:00"), "STANDARD").dispatchToday).toBe(
      true,
    );
  });

  it("the working-day numbers match the text shown at checkout", () => {
    expect(SHIPPING.STANDARD.days).toBe(
      `${SHIPPING.STANDARD.workingDays.min}–${SHIPPING.STANDARD.workingDays.max} working days`,
    );
    expect(SHIPPING.EXPRESS.workingDays).toEqual({ min: 1, max: 1 });
  });

  it("words the range briefly", () => {
    expect(formatDayRange("2026-11-19", "2026-11-19")).toBe("Thu 19 Nov");
    expect(formatDayRange("2026-11-20", "2026-11-24")).toBe("Fri 20 – Tue 24 Nov");
    expect(formatDayRange("2026-11-30", "2026-12-02")).toBe("Mon 30 Nov – Wed 2 Dec");
    expect(deliveryLines(berlin("2026-11-18T10:00"))).toEqual({
      order: "Order by 14:00 today",
      standard: "Fri 20 – Tue 24 Nov",
      express: "Thu 19 Nov",
    });
    expect(deliveryLines(berlin("2026-11-18T18:00")).order).toBe("Order today");
  });

  it("renders a placeholder on the server (cached page) and nothing when sold out", () => {
    expect(renderToStaticMarkup(createElement(DeliveryEstimate, { stock: 5 }))).toBe(
      '<div aria-hidden="true" class="h-10"></div>',
    );
    expect(renderToStaticMarkup(createElement(DeliveryEstimate, { stock: 0 }))).toBe("");
  });
});
