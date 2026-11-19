import { describe, expect, it } from "vitest";

import { dateWindow } from "./collection-admin";

describe("dateWindow", () => {
  it("says the window in words", () => {
    expect(dateWindow(null, null)).toBe("Always");
    expect(dateWindow("2026-12-01", null)).toBe("From 1 Dec 2026");
    expect(dateWindow(null, "2027-02-28")).toBe("Until 28 Feb 2027");
    expect(dateWindow("2026-12-01", "2027-02-28")).toBe("1 Dec 2026 – 28 Feb 2027");
  });
});
