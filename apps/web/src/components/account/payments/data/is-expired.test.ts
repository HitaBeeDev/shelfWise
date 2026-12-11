import { expect, it } from "vitest";

import { isExpired } from "./is-expired";

const now = new Date(2026, 11, 11);

it("treats a card as valid through the end of its expiry month", () => {
  expect(isExpired(12, 2026, now)).toBe(false);
  expect(isExpired(1, 2027, now)).toBe(false);
});

it("marks a card expired once its month has passed", () => {
  expect(isExpired(11, 2026, now)).toBe(true);
  expect(isExpired(12, 2025, now)).toBe(true);
});

it("never marks a method without an expiry as expired", () => {
  expect(isExpired(null, null, now)).toBe(false);
  expect(isExpired(5, null, now)).toBe(false);
});
