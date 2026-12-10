import { setup } from "./order-expiry.fixture.js";

describe("order expiry (database) · expiry policy", () => {
  const fixture = setup();
  const { orderWith, status, cancelledFor, unreachable } = fixture;

  it("★ expires a PENDING order older than 24 h and cancels its PaymentIntent", async () => {
    const id = await orderWith("PENDING", 25);
    await fixture.expiry.expireAbandoned();
    expect(await status(id)).toBe("EXPIRED");
    expect(cancelledFor(id)).toEqual([[`pi_${id}`, id]]);
  });

  it("leaves younger PENDING orders, and orders past PENDING, alone", async () => {
    const young = await orderWith("PENDING", 23);
    const others = await Promise.all(
      (["AUTHORIZED", "PAID", "CANCELLED", "EXPIRED"] as const).map((s) => orderWith(s, 48)),
    );
    await fixture.expiry.expireAbandoned();
    expect(await status(young)).toBe("PENDING");
    expect(await Promise.all(others.map(status))).toEqual([
      "AUTHORIZED",
      "PAID",
      "CANCELLED",
      "EXPIRED",
    ]);
    expect(cancelledFor(young, ...others)).toEqual([]);
  });

  it("expires an order whose payment was never started, without asking Stripe", async () => {
    const id = await orderWith("PENDING", 30, false);
    await fixture.expiry.expireAbandoned();
    expect(await status(id)).toBe("EXPIRED");
    expect(cancelledFor(id)).toEqual([]);
  });

  it("★ keeps the order PENDING when Stripe can't be reached, and expires it on the next run", async () => {
    const stuck = await orderWith("PENDING", 26);
    const fine = await orderWith("PENDING", 26);
    unreachable.add(`pi_${stuck}`);
    const first = await fixture.expiry.expireAbandoned();
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(await status(stuck)).toBe("PENDING"); // never EXPIRED with a live payment
    expect(await status(fine)).toBe("EXPIRED"); // one failure doesn't stop the others

    unreachable.clear();
    await fixture.expiry.expireAbandoned();
    expect(await status(stuck)).toBe("EXPIRED");
    expect(cancelledFor(stuck)).toEqual([[`pi_${stuck}`, stuck]]);
  });
});
