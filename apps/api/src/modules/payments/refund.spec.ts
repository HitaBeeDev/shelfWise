import { refundOutcome } from "./refund.js";

describe("refundOutcome", () => {
  it("restocks a full refund before dispatch", () => {
    for (const status of ["PAID", "FULFILLED"]) {
      expect(refundOutcome(status, true)).toMatchObject({ action: "refund", restock: true });
    }
  });

  it("★ marks a full refund after dispatch REFUNDED but waits for the returned copy", () => {
    for (const status of ["SHIPPED", "DELIVERED"]) {
      expect(refundOutcome(status, true)).toMatchObject({ action: "refund", restock: false });
    }
  });

  it("leaves the order as it is for a partial refund", () => {
    for (const status of ["PAID", "SHIPPED"]) {
      expect(refundOutcome(status, false).action).toBe("none");
    }
  });

  it("does nothing twice, and nothing for an order that was never captured", () => {
    for (const status of ["REFUNDED", "PENDING", "AUTHORIZED", "CANCELLED", "EXPIRED"]) {
      expect(refundOutcome(status, true).action).toBe("none");
    }
  });
});
