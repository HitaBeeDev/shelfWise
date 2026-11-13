import {
  allowedOrderActions,
  canTransition,
  ORDER_TRANSITIONS,
  orderActionTarget,
  type OrderStatus,
  orderStatusSchema,
} from "@shelfwise/shared";

const ALL = orderStatusSchema.options;
const FINAL: OrderStatus[] = ["CANCELLED", "EXPIRED", "REFUNDED"];

/** ★ The order status machine (CHECKLIST 14.4), every pair of statuses. */
describe("canTransition", () => {
  it("allows exactly the listed moves, and nothing else", () => {
    const allowed = ALL.flatMap((from) =>
      ALL.filter((to) => canTransition(from, to)).map((to) => `${from} → ${to}`),
    );
    expect(allowed).toEqual([
      "PENDING → AUTHORIZED",
      "PENDING → CANCELLED",
      "PENDING → EXPIRED",
      "AUTHORIZED → PAID",
      "AUTHORIZED → CANCELLED",
      "PAID → FULFILLED",
      "PAID → REFUNDED",
      "FULFILLED → SHIPPED",
      "FULFILLED → REFUNDED",
      "SHIPPED → DELIVERED",
      "SHIPPED → REFUNDED",
      "DELIVERED → REFUNDED",
    ]);
  });

  it("never leaves a final status, and never stays put", () => {
    for (const from of FINAL) expect(ALL.filter((to) => canTransition(from, to))).toEqual([]);
    for (const s of ALL) expect(canTransition(s, s)).toBe(false);
  });

  it("★ never skips the payment: nothing reaches PAID but AUTHORIZED, nothing ships unpaid", () => {
    expect(ALL.filter((from) => canTransition(from, "PAID"))).toEqual(["AUTHORIZED"]);
    expect(ALL.filter((from) => canTransition(from, "AUTHORIZED"))).toEqual(["PENDING"]);
    expect(ALL.filter((from) => canTransition(from, "FULFILLED"))).toEqual(["PAID"]);
    // Money taken can't become CANCELLED or EXPIRED: it must be refunded.
    for (const from of ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] as const) {
      expect(canTransition(from, "CANCELLED")).toBe(false);
      expect(canTransition(from, "EXPIRED")).toBe(false);
    }
  });

  it("covers every status, and only real ones", () => {
    expect(Object.keys(ORDER_TRANSITIONS).sort()).toEqual([...ALL].sort());
    for (const targets of Object.values(ORDER_TRANSITIONS)) {
      for (const to of targets) expect(ALL).toContain(to);
    }
  });

  it("agrees with the admin's actions: each one leads to an allowed status", () => {
    for (const from of ALL) {
      for (const action of allowedOrderActions(from)) {
        expect(canTransition(from, orderActionTarget(from, action))).toBe(true);
      }
    }
    expect(orderActionTarget("PAID", "CANCEL")).toBe("REFUNDED");
    expect(orderActionTarget("AUTHORIZED", "CANCEL")).toBe("CANCELLED");
  });
});
