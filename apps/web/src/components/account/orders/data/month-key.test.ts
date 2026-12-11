import { expect, it } from "vitest";

import { monthKey } from "./month-key";

it("reads the month on Berlin's calendar", () => {
  expect(monthKey("2026-11-30T23:30:00Z")).toBe("2026-12");
});
