import { describe, expect, it } from "vitest";

import { backoffDelay } from "./backoff-delay";
import { catchUpSince } from "./catch-up-since";
import { BACKOFF, CATCH_UP_OVERLAP_MS } from "./order-feed.constants";

describe("backoffDelay", () => {
  const mid = () => 0.5; // no jitter

  it("doubles from 1 s and stops at 30 s", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 10].map((a) => backoffDelay(a, mid))).toEqual([
      1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000,
    ]);
  });

  it("spreads retries ±50% so tabs don't reconnect in lockstep", () => {
    expect(backoffDelay(2, () => 0)).toBe(2000);
    expect(backoffDelay(2, () => 1)).toBe(6000);
    expect(backoffDelay(20, () => 1)).toBe(BACKOFF.maxMs * 1.5);
  });
});

describe("catchUpSince", () => {
  it("starts a minute before the last thing seen", () => {
    const last = Date.parse("2026-11-03T10:00:00.000Z");
    expect(catchUpSince(last)).toBe(new Date(last - CATCH_UP_OVERLAP_MS).toISOString());
    expect(catchUpSince(last)).toBe("2026-11-03T09:59:00.000Z");
  });
});
