import { orderHistory } from "./order-history.js";

const at = (minute: number) => new Date(Date.UTC(2026, 10, 13, 12, minute));

describe("orderHistory", () => {
  it("is just 'placed' for a PENDING order", () => {
    expect(
      orderHistory({ status: "PENDING", createdAt: at(0), authorizedAt: null, updatedAt: at(5) }),
    ).toEqual([{ status: "PENDING", at: at(0).toISOString() }]);
  });

  it("adds the authorisation, and the current status at its last change", () => {
    expect(
      orderHistory({ status: "PAID", createdAt: at(0), authorizedAt: at(2), updatedAt: at(3) }),
    ).toEqual([
      { status: "PENDING", at: at(0).toISOString() },
      { status: "AUTHORIZED", at: at(2).toISOString() },
      { status: "PAID", at: at(3).toISOString() },
    ]);
  });

  it("doesn't repeat AUTHORIZED, and skips it for orders that never got there", () => {
    expect(
      orderHistory({
        status: "AUTHORIZED",
        createdAt: at(0),
        authorizedAt: at(1),
        updatedAt: at(9),
      }).map((h) => h.status),
    ).toEqual(["PENDING", "AUTHORIZED"]);
    expect(
      orderHistory({
        status: "EXPIRED",
        createdAt: at(0),
        authorizedAt: null,
        updatedAt: at(9),
      }).map((h) => h.status),
    ).toEqual(["PENDING", "EXPIRED"]);
  });

  it("uses the recorded events when there are any", () => {
    expect(
      orderHistory({
        status: "SHIPPED",
        createdAt: at(0),
        authorizedAt: at(1),
        updatedAt: at(9),
        statusEvents: [
          { status: "PENDING", at: at(0) },
          { status: "AUTHORIZED", at: at(1) },
          { status: "PAID", at: at(2) },
          { status: "FULFILLED", at: at(5) },
          { status: "SHIPPED", at: at(7) },
        ],
      }).map((h) => `${h.status}@${new Date(h.at).getUTCMinutes()}`),
    ).toEqual(["PENDING@0", "AUTHORIZED@1", "PAID@2", "FULFILLED@5", "SHIPPED@7"]);
  });
});
