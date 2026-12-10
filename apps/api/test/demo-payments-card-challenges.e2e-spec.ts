import { checkoutResponseSchema } from "@shelfwise/shared";

import { setup } from "./demo-payments.fixture.js";

describe("demo payments, gift cards, promo codes, invoices (database) · card challenges", () => {
  const { cartWith, checkout, confirm, card, orderRow, api } = setup();

  it("★ 3-D Secure asks first; a decline keeps the order PENDING for a retry with PayPal", async () => {
    const cookie = await cartWith(1);
    const order = checkoutResponseSchema.parse((await checkout(cookie)).body);

    const challenge = await confirm(order.clientSecret, card("4000 0025 0000 3155"));
    expect(challenge.body).toMatchObject({ status: "requires_action" });
    const failed3ds = await confirm(order.clientSecret, {
      ...card("4000 0025 0000 3155"),
      threeDSecure: "fail",
    });
    expect(failed3ds.body).toMatchObject({ status: "failed" });

    const declined = await confirm(order.clientSecret, card("4000 0000 0000 9995"));
    expect(declined.body).toMatchObject({
      status: "failed",
      message: "Your card has insufficient funds.",
    });
    expect((await orderRow(order.orderId)).status).toBe("PENDING");

    // Retry from the confirmation page: same PaymentIntent, only for the order's owner.
    await api().post(`/api/v1/orders/${order.orderNumber}/payment`).expect(404); // another guest
    const again = checkoutResponseSchema.parse(
      (
        await api()
          .post(`/api/v1/orders/${order.orderNumber}/payment`)
          .set("Cookie", cookie)
          .expect(200)
      ).body,
    );
    expect(again.clientSecret).toBe(order.clientSecret);

    const paypal = await confirm(again.clientSecret, { method: "paypal", approval: "approve" });
    expect(paypal.body).toMatchObject({ status: "succeeded", paymentLabel: "PayPal" });
    expect((await orderRow(order.orderId)).status).toBe("AUTHORIZED");
    await api()
      .post(`/api/v1/orders/${order.orderNumber}/payment`)
      .set("Cookie", cookie)
      .expect(409);
  });
});
