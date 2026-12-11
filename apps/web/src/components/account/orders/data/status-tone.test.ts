import { expect, it } from "vitest";

import { STATUS_TONE } from "./status-tone";

it("marks delivery as done, unpaid as pending and cancellation as failed", () => {
  expect([STATUS_TONE.DELIVERED, STATUS_TONE.PENDING, STATUS_TONE.CANCELLED]).toEqual([
    "done",
    "pending",
    "failed",
  ]);
});
