import { type CheckoutResponse, DEMO_ACCOUNTS, type Order } from "@shelfwise/shared";

import { EMAIL_JOBS } from "../src/queues/email-job.js";
import { setup } from "./demo-visitors.fixture.js";

describe("demo visitors · checkout", () => {
  const fixture = setup();

  it("★ orders with credit and a test card, without touching stock or keeping a real address", async () => {
    const visitor = await fixture.oneClick();
    const items = await fixture.prisma.cartItem.findMany({
      where: { cart: { userId: visitor.id } },
      select: { product: { select: { id: true, stock: true } } },
    });
    const body = {
      email: "a.real.person@gmail.com",
      shippingMethod: "EXPRESS",
      useStoreCredit: true,
      shippingAddress: {
        fullName: "Demo Reader",
        line1: "Musterstraße 12",
        postalCode: "12345",
        city: "Musterstadt",
        country: "DE",
      },
    };
    const created = await visitor.send("post", "/checkout", body);
    expect(created.body).toMatchObject({ paymentProvider: "demo" });
    expect(created.status).toBe(201);
    const { orderNumber, clientSecret, totals } = created.body as CheckoutResponse;
    expect(totals.giftCardCents).toBeGreaterThan(0);

    const payment =
      totals.giftCardCents === totals.totalCents
        ? { method: "gift_card" }
        : {
            method: "card",
            card: {
              number: "4242424242424242",
              expMonth: 12,
              expYear: 2032,
              cvc: "123",
              holder: "Demo Reader",
            },
          };
    const paid = await visitor.send("post", "/payments/demo/confirm", { clientSecret, payment });
    expect(paid.body).toMatchObject({ status: "succeeded" });

    const order = (await visitor.get(`/orders/${orderNumber}`).expect(200)).body as Order;
    expect(order.email).toBe(DEMO_ACCOUNTS.guest.email);
    expect(["AUTHORIZED", "PAID"]).toContain(order.status);
    for (const { product } of items) {
      const now = await fixture.prisma.product.findUniqueOrThrow({
        where: { id: product.id },
        select: { stock: true },
      });
      expect(now.stock).toBe(product.stock);
    }
  });

  it("★ composes but never sends its emails", async () => {
    const visitor = await fixture.oneClick();
    const { id } = await fixture.prisma.order.findFirstOrThrow({
      where: { userId: visitor.id, status: "SHIPPED" },
      select: { id: true },
    });
    const job = { name: EMAIL_JOBS.orderConfirmation, data: { orderId: id } };
    expect(await fixture.emails.run(job)).toBe("skipped: demo account");
  });
});
