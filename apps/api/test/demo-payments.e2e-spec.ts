import { checkoutResponseSchema, demoConfirmResponseSchema } from "@shelfwise/shared";

import { InvoicesService } from "../src/modules/orders/invoice/invoices.service.js";
import { PaymentCapture } from "../src/modules/payments/payment-capture.service.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { setup } from "./demo-payments.fixture.js";

describe("demo payments, gift cards, promo codes, invoices (database) · capture and invoice", () => {
  const fixture = setup();
  const { cartWith, checkout, confirm, card, orderRow, api, until } = fixture;

  it("uses the demo provider without a Stripe key", () => {
    expect(fixture.app.get(PaymentGateway).provider).toBe("demo");
  });

  it("★ card → AUTHORIZED through the webhook handlers → capture job → PAID → invoice", async () => {
    const cookie = await cartWith(2);
    const order = checkoutResponseSchema.parse((await checkout(cookie)).body);
    expect(order.paymentProvider).toBe("demo");
    expect(order.clientSecret).toMatch(/^pi_demo_[0-9a-f]{24}_secret_/);

    const res = demoConfirmResponseSchema.parse(
      (await confirm(order.clientSecret, card("4242 4242 4242 4242"))).body,
    );
    expect(res).toEqual({ status: "succeeded", message: null, paymentLabel: "Visa •••• 4242" });
    expect(await orderRow(order.orderId)).toMatchObject({
      status: "AUTHORIZED",
      paymentLabel: "Visa •••• 4242",
    });
    // Paid already: never charged twice.
    await confirm(order.clientSecret, card("4242 4242 4242 4242"), 409);

    // Not yet paid: no invoice.
    const token = fixture.app.get(InvoicesService).invoiceToken(order.orderId);
    await api().get(`/api/v1/orders/${order.orderNumber}/invoice?token=${token}`).expect(409);

    expect(await fixture.app.get(PaymentCapture).capture(order.orderId)).toBe("captured");
    await until(async () => (await orderRow(order.orderId)).status === "PAID");

    await api().get(`/api/v1/orders/${order.orderNumber}/invoice`).expect(404); // no token
    await api()
      .get(`/api/v1/orders/${order.orderNumber}/invoice?token=${"0".repeat(40)}`)
      .expect(404);
    const pdf = await api()
      .get(`/api/v1/orders/${order.orderNumber}/invoice?token=${token}`)
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => done(null, Buffer.concat(chunks)));
      })
      .expect(200)
      .expect("Content-Type", "application/pdf");
    expect((pdf.body as Buffer).subarray(0, 8).toString("latin1")).toBe("%PDF-1.4");
    expect(String(pdf.headers["content-disposition"])).toContain(
      order.orderNumber.replace("SW-", "RE-"),
    );
  });

  it("refuses a client secret the API didn't sign", async () => {
    const forged = `pi_demo_${"a".repeat(24)}_secret_${"b".repeat(32)}`;
    await confirm(forged, card("4242 4242 4242 4242"), 400);
  });
});
