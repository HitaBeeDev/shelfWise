import { deliveryEstimate, germanPublicHolidays, isWorkingDay } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { berlin } from "./DeliveryEstimate.fixtures";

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
});
