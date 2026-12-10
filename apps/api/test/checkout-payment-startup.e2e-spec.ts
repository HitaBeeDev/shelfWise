import { type ApiErrorBody, checkoutResponseSchema } from "@shelfwise/shared";

import { AdminEvents } from "../src/modules/events/admin-events.js";
import { PaymentsNotConfiguredException } from "../src/modules/payments/payment-gateway.js";
import { setup } from "./checkout.fixture.js";

describe("POST /checkout (database) · payment startup", () => {
  const fixture = setup();
  const { guestWith, books, checkout, gateway, ordersFor } = fixture;

  it("★ tells the admin feed about the order (order.created) once its payment has started", async () => {
    const publish = vi.spyOn(fixture.app.get(AdminEvents), "publish");
    try {
      const cookie = await guestWith([
        [books.a, 2],
        [books.b, 1],
      ]);
      const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
      const order = await fixture.prisma.order.findUniqueOrThrow({ where: { id: body.orderId } });
      expect(publish).toHaveBeenCalledExactlyOnceWith({
        name: "order.created",
        payload: {
          orderId: body.orderId,
          number: body.orderNumber,
          totalCents: 4998,
          itemCount: 3,
          at: order.createdAt.toISOString(),
        },
      });
      expect(order.stripePaymentIntentId).not.toBeNull(); // committed with its payment first

      // No payment, no order: nothing for the feed either.
      publish.mockClear();
      gateway.fail = new Error("Stripe is down");
      await checkout(await guestWith([[books.a, 1]])).expect(502);
      expect(publish).not.toHaveBeenCalled();
    } finally {
      publish.mockRestore();
    }
  });

  it("leaves no order behind when the payment can't be started", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    const before = await ordersFor();
    gateway.fail = new Error("Stripe is down");
    const down = await checkout(cookie).expect(502);
    // Every 5xx reaches the shopper as the generic message (exception filter); the status
    // tells the web app to offer "try again".
    expect((down.body as ApiErrorBody).message).toBe(
      "Something went wrong on our side. Please try again.",
    );
    gateway.fail = new PaymentsNotConfiguredException();
    await checkout(cookie).expect(503);
    expect(await ordersFor()).toBe(before);
  });
});
