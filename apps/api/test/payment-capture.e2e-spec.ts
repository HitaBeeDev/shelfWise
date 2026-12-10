import { setup } from "./payment-capture.fixture.js";

describe("capture job (database) · capture eligibility", () => {
  const fixture = setup();
  const { orderWith, run, captured, status } = fixture;

  it("captures an AUTHORIZED order once, with its own PaymentIntent and the order id", async () => {
    const id = await orderWith("AUTHORIZED");
    expect(await run(id)).toBe("captured");
    expect(captured).toEqual([[`pi_${id}`, id]]); // the gateway keys it capture:{orderId}
    // PAID comes from Stripe's payment_intent.succeeded webhook, not from the job.
    expect(await status(id)).toBe("AUTHORIZED");
  });

  it("is done when Stripe says it was captured already (a retried or duplicated job)", async () => {
    const id = await orderWith("AUTHORIZED");
    fixture.nextResult = "already-captured";
    expect(await run(id)).toBe("already-captured");
  });

  it("never asks Stripe for orders already paid", async () => {
    for (const s of ["PAID", "SHIPPED"] as const) {
      expect(await run(await orderWith(s))).toBe("already-captured");
    }
    expect(captured).toEqual([]);
  });

  it("★ never takes money for an order whose stock isn't reserved, or that is cancelled or expired", async () => {
    for (const s of ["PENDING", "CANCELLED", "EXPIRED"] as const) {
      expect(await run(await orderWith(s))).toBe(`skipped: ${s}`);
    }
    expect(await run(await orderWith("AUTHORIZED", null))).toBe("skipped: AUTHORIZED");
    expect(captured).toEqual([]);
  });
});
