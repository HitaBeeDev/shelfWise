import { expect, it } from "vitest";

import { berlinDay } from "./berlin-day";

it("turns at midnight in Berlin, not UTC", () => {
  expect(berlinDay(new Date("2026-06-01T21:59:00Z"))).toBe(
    berlinDay(new Date("2026-06-01T12:00:00Z")),
  );
  expect(berlinDay(new Date("2026-06-01T22:01:00Z"))).toBe(
    berlinDay(new Date("2026-06-01T12:00:00Z")) + 1,
  );
});
