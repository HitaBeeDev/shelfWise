import { checkoutResponseSchema, giftCardBalanceSchema } from "@shelfwise/shared";

import { OrderTransactions } from "../src/modules/events/order-transactions.js";
import { transitionOrder } from "../src/modules/orders/transition-order.js";
import { setup } from "./demo-payments.fixture.js";

describe("demo payments, gift cards, promo codes, invoices (database) · gift card checkout", () => {
  const fixture = setup();
  const { buyGiftCard, api, cartWith, checkout, confirm, card, orderRow, giftCardIds } = fixture;

  it("★ gift cards pay part of an order, go back to the card when it ends, or pay it all", async () => {
    const code = await buyGiftCard(1000);
    const balance = async () =>
      giftCardBalanceSchema.parse(
        (
          await api()
            .post("/api/v1/gift-cards/balance")
            .send({ code: code.toLowerCase() })
            .expect(200)
        ).body,
      ).balanceCents;
    expect(await balance()).toBe(1000);
    await api()
      .post("/api/v1/gift-cards/balance")
      .send({ code: "SWGC-AAAA-BBBB-CCCC" })
      .expect(404);

    // €16 + €3.95 shipping = €19.95; the card pays €10, the card method €9.95.
    const cookie = await cartWith(1);
    const order = checkoutResponseSchema.parse(
      (await checkout(cookie, { giftCardCodes: [code] })).body,
    );
    expect(order.totals).toMatchObject({ totalCents: 1995, giftCardCents: 1000 });
    expect(await balance()).toBe(0);
    // It expires unpaid: the €10 go back to the card.
    await fixture.app
      .get(OrderTransactions)
      .run((tx) => transitionOrder(tx, order.orderId, "PENDING", "EXPIRED"));
    expect(await balance()).toBe(1000);

    // A €25 card covers a whole €19.95 order: "pay" with the gift card itself.
    const big = await buyGiftCard(2500);
    const cookie2 = await cartWith(1);
    const covered = checkoutResponseSchema.parse(
      (await checkout(cookie2, { giftCardCodes: [big] })).body,
    );
    expect(covered.totals.giftCardCents).toBe(1995);
    await confirm(covered.clientSecret, card("4242 4242 4242 4242")).then((r) =>
      expect(r.body).toMatchObject({ status: "failed" }),
    );
    const paid = await confirm(covered.clientSecret, { method: "gift_card" });
    expect(paid.body).toMatchObject({ status: "succeeded" });
    expect((await orderRow(covered.orderId)).status).toBe("AUTHORIZED");

    // The ledger always adds up to the balance.
    const ledger = await fixture.prisma.giftCardTransaction.aggregate({
      where: { giftCardId: { in: giftCardIds } },
      _sum: { amountCents: true },
    });
    const cards = await fixture.prisma.giftCard.aggregate({
      where: { id: { in: giftCardIds } },
      _sum: { balanceCents: true },
    });
    expect(ledger._sum.amountCents).toBe(cards._sum.balanceCents);
  });
});
