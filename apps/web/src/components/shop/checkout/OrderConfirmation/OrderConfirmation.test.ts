import { describe, expect, it } from "vitest";

import { confirmationView } from "./confirmation-view";
import { nextPollMs } from "./next-poll-ms";

/*
 * Never trust the client redirect: Stripe's `redirect_status` is a
 * query parameter anyone can type. The page only says "paid" when the order's status on
 * the server (written by the signed webhooks) says so.
 */
describe("confirmation page: proof of payment", () => {
  const view = (status: Parameters<typeof confirmationView>[0], stripeSaysFailed = false) =>
    confirmationView(status, null, "a@example.test", stripeSaysFailed).kind;

  it("doesn't call the order paid until the server does, whatever the URL says", () => {
    // redirect_status=succeeded arrives as "not failed": the server status decides.
    expect(view(undefined)).toBe("processing");
    expect(view("PENDING")).toBe("processing");
    expect(view("AUTHORIZED")).toBe("processing");
    for (const status of ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] as const) {
      expect(view(status)).toBe("paid");
    }
  });

  it("lets a failed redirect only admit failure early, never override the server", () => {
    expect(view("PENDING", true)).toBe("problem"); // nothing reserved or charged yet
    expect(view(undefined, true)).toBe("problem");
    expect(view("PAID", true)).toBe("paid"); // the webhook said paid: that wins
  });

  it("explains a sold-out cancellation from the server's reason", () => {
    const sold = confirmationView("CANCELLED", "OUT_OF_STOCK", undefined, false);
    expect(sold).toMatchObject({
      kind: "problem",
      title: "A book sold out just before your payment",
    });
  });
});

/*
 * The webhook may arrive after the browser does: the page keeps polling the server until
 * the order reaches a final status, so a late webhook still turns "confirming" into "paid".
 */
describe("confirmation page: polling until the webhook lands", () => {
  it("keeps polling while the order is unknown, pending or only authorised", () => {
    expect(nextPollMs(undefined, false)).toBeGreaterThan(0);
    expect(nextPollMs("PENDING", false)).toBeGreaterThan(0);
    expect(nextPollMs("AUTHORIZED", false)).toBeGreaterThan(0);
  });

  it("stops once the status is final", () => {
    for (const status of [
      "PAID",
      "FULFILLED",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "EXPIRED",
      "REFUNDED",
    ] as const) {
      expect(nextPollMs(status, false)).toBe(false);
    }
  });

  it("stops after giving up, even if still pending", () => {
    expect(nextPollMs("PENDING", true)).toBe(false);
    expect(nextPollMs(undefined, true)).toBe(false);
  });

  it("★ offers to pay the same order again after a failed payment (CHECKLIST 25.8)", () => {
    expect(confirmationView("PENDING", null, undefined, true, "SW-2026-000042")).toMatchObject({
      kind: "problem",
      action: { href: "/checkout/pay?order=SW-2026-000042", label: "Retry payment" },
    });
    // A cancelled order can't be paid any more: back to checkout instead.
    expect(
      confirmationView("CANCELLED", "PAYMENT_FAILED", undefined, false, "SW-2026-000042"),
    ).toMatchObject({ action: { href: "/checkout" } });
  });
});
