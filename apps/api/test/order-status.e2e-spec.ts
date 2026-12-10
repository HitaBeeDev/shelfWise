import { orderStatusResponseSchema } from "@shelfwise/shared";

import { setup } from "./order-status.fixture.js";

describe("GET /orders/:number/status (database) · order access", () => {
  const fixture = setup();
  const { checkout, statusOf, webhook, api, carts, users } = fixture;

  it("shows the guest who placed the order its real status, not what the redirect claims", async () => {
    const { number, orderId, cookie } = await checkout();
    // Stripe's redirect says "succeeded"; the order is PENDING until the webhook says so.
    const res = await statusOf(
      number,
      cookie,
      "?payment_intent=pi_x&redirect_status=succeeded",
    ).expect(200);
    expect(orderStatusResponseSchema.parse(res.body)).toEqual({
      number,
      status: "PENDING",
      cancelReason: null,
    });
    // The webhooks land after the browser: each later poll (same request) sees the change.
    const total = (await fixture.prisma.order.findUniqueOrThrow({ where: { id: orderId } }))
      .totalCents;
    await webhook("authorised", orderId, total);
    expect((await statusOf(number, cookie).expect(200)).body).toMatchObject({
      status: "AUTHORIZED",
    });
    await webhook("captured", orderId, total);
    expect((await statusOf(number, cookie).expect(200)).body).toMatchObject({ status: "PAID" });
  });

  it("is a 404 for anyone else, the same as for a number that doesn't exist", async () => {
    const { number } = await checkout();
    const other = await api().get("/api/v1/cart").expect(200);
    carts.push((other.body as { id: string }).id);
    const otherCookie = String(other.headers["set-cookie"]).split(";")[0]!;
    await statusOf(number, otherCookie).expect(404);
    await statusOf(number).expect(404); // no cookie at all
    await statusOf("SW-1999-000001", otherCookie).expect(404);
    fixture.signedInUser = users[1]!; // a signed-in stranger
    await statusOf(number).expect(404);
  });

  it("shows a signed-in customer their own order, from any device", async () => {
    fixture.signedInUser = users[0]!;
    const { number } = await checkout();
    expect((await statusOf(number).expect(200)).body).toMatchObject({ number, status: "PENDING" });
    fixture.signedInUser = users[1]!;
    await statusOf(number).expect(404);
  });
});
