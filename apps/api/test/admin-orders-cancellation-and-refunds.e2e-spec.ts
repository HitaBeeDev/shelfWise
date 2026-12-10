import { orderSchema } from "@shelfwise/shared";

type ApiErrorBody = { message: string };

import { setup } from "./admin-orders.fixture.js";

describe("PATCH /admin/orders/:id/status (database) · cancellation and refunds", () => {
  const fixture = setup();
  const { orderIn, stock, patch, stripe, row } = fixture;

  it("★ cancels an authorised order: card released, copies back, the admin's reason kept", async () => {
    const id = await orderIn("AUTHORIZED");
    const before = await stock();
    const order = orderSchema.parse(
      (await patch(id, { action: "CANCEL", reason: "CUSTOMER_REQUEST" }).expect(200)).body,
    );
    expect(order).toMatchObject({ status: "CANCELLED", cancelReason: "CUSTOMER_REQUEST" });
    expect(stripe).toEqual([`release pi_${id}`]);
    expect(await stock()).toBe(before + 2);
  });

  it("cancels a pending order without touching stock (it never took any)", async () => {
    const id = await orderIn("PENDING");
    const before = await stock();
    await patch(id, { action: "CANCEL", reason: "ADMIN" }).expect(200);
    expect(await row(id)).toMatchObject({ status: "CANCELLED", cancelReason: "ADMIN" });
    expect(stripe).toEqual([`release pi_${id}`]);
    expect(await stock()).toBe(before);
  });

  it("★ cancelling a paid order refunds it once and puts the copies back", async () => {
    for (const status of ["PAID", "FULFILLED"] as const) {
      const id = await orderIn(status);
      const before = await stock();
      const order = orderSchema.parse(
        (await patch(id, { action: "CANCEL", reason: "ADMIN" }).expect(200)).body,
      );
      expect(order).toMatchObject({ status: "REFUNDED", cancelReason: null });
      expect(await stock()).toBe(before + 2);
      // A second click: final status, no second refund.
      await patch(id, { action: "CANCEL", reason: "ADMIN" }).expect(409);
      expect(stripe.filter((s) => s.endsWith(id))).toEqual([`refund pi_${id}`]);
    }
  });

  it("★ leaves the order as it was when Stripe can't be reached", async () => {
    const id = await orderIn("PAID");
    const before = await stock();
    fixture.stripeDown = true;
    const res = await patch(id, { action: "CANCEL", reason: "ADMIN" }).expect(502);
    // Like every 5xx, the generic message (exception filter); 502 tells the UI to retry.
    expect((res.body as ApiErrorBody).message).toBe(
      "Something went wrong on our side. Please try again.",
    );
    expect((await row(id)).status).toBe("PAID");
    expect(await stock()).toBe(before);
  });
});
