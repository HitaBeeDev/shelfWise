import { deliveryEstimate, germanPublicHolidays, isWorkingDay, SHIPPING } from "@shelfwise/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DeliveryEstimate, deliveryLines, formatDayRange } from "./DeliveryEstimate";

// Berlin is UTC+1 in winter, UTC+2 in summer.
const berlin = (local: string, offset = "+01:00") => new Date(`${local}${offset}`);

describe("estimated delivery date (CHECKLIST 25.1)", () => {
  it("★ before the cutoff ships today, after it the next working day", () => {
    // Wednesday 18 Nov 2026
    expect(deliveryEstimate(berlin("2026-11-18T13:59"), "STANDARD")).toEqual({
      dispatchToday: true,
      dispatchDate: "2026-11-18",
      earliest: "2026-11-20",
      latest: "2026-11-24", // Fri + weekend skipped
    });
    expect(deliveryEstimate(berlin("2026-11-18T14:00"), "STANDARD")).toMatchObject({
      dispatchToday: false,
      dispatchDate: "2026-11-19",
      earliest: "2026-11-23",
      latest: "2026-11-25",
    });
    expect(deliveryEstimate(berlin("2026-11-18T09:00"), "EXPRESS")).toMatchObject({
      earliest: "2026-11-19",
      latest: "2026-11-19",
    });
  });

  it("a weekend order ships on Monday", () => {
    expect(deliveryEstimate(berlin("2026-11-21T10:00"), "EXPRESS")).toMatchObject({
      dispatchToday: false,
      dispatchDate: "2026-11-23",
      earliest: "2026-11-24",
    });
  });

  it("skips Germany's public holidays, Easter-based ones included", () => {
    expect([...germanPublicHolidays(2027)]).toEqual([
      "2027-01-01",
      "2027-03-26", // Karfreitag
      "2027-03-29", // Ostermontag
      "2027-05-01",
      "2027-05-06", // Himmelfahrt
      "2027-05-17", // Pfingstmontag
      "2027-10-03",
      "2027-12-25",
      "2027-12-26",
    ]);
    expect(isWorkingDay("2026-12-24")).toBe(true);
    // Wed 23 Dec 2026 after the cutoff: Thu 24 ships, then 25/26 + weekend are skipped
    expect(deliveryEstimate(berlin("2026-12-23T15:00"), "STANDARD")).toMatchObject({
      dispatchDate: "2026-12-24",
      earliest: "2026-12-29",
      latest: "2026-12-31",
    });
    // Maundy Thursday 2027 after the cutoff: Good Friday and Easter Monday are skipped
    expect(deliveryEstimate(berlin("2027-03-25T16:00"), "EXPRESS")).toMatchObject({
      dispatchDate: "2027-03-30",
      earliest: "2027-03-31",
    });
  });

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
