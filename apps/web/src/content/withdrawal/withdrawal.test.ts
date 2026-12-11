import { describe, expect, it } from "vitest";

import { WITHDRAWAL_DAYS } from "./withdrawal.constants";
import { withdrawalNote } from "./withdrawal-note";
import { withdrawalSummary } from "./withdrawal-summary";

describe("withdrawal terms (CHECKLIST 25.1)", () => {
  it("says the same thing under the buy button and at checkout", () => {
    expect(WITHDRAWAL_DAYS).toBe(14);
    expect(withdrawalNote()).toBe("14 days to change your mind. Return postage is on you.");
    // Checkout's review step agrees too.
    expect(withdrawalSummary().join(" ")).toMatch(/within 14 days.*you pay the direct cost/);
  });
});
