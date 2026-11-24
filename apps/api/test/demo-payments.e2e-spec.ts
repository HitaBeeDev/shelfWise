import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  checkoutQuoteSchema,
  checkoutResponseSchema,
  demoConfirmResponseSchema,
  giftCardBalanceSchema,
  giftCardPurchaseResponseSchema,
  giftCardWalletSchema,
  orderSchema,
  savedPaymentMethodsSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { OrderTransactions } from "../src/modules/events/order-transactions.js";
import { OrderPaymentService } from "../src/modules/orders/order-payment.service.js";
import { transitionOrder } from "../src/modules/orders/transition-order.js";
import { PaymentJobs } from "../src/modules/payments/payment.jobs.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ The demo payment provider end to end (CHECKLIST 25.8), against Postgres and Redis:
 * checkout → `POST /payments/demo/confirm` → the same webhook handlers as Stripe's
 * (stock reserved, AUTHORIZED) → the capture job → PAID; declines, 3-D Secure, retrying
 * with another method, promo codes (shipping only), gift cards (partial and full),
 * store credit, saved methods, and the invoice PDF.
 */
describe("demo payments, gift cards, promo codes, invoices (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `demo-pay-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const book = randomUUID();
  const giftCardIds: string[] = [];
  const carts: string[] = [];
  let signedIn = false;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: userId, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `demo-pay-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({ data: { id: userId, email, name: "Demo Pay" } });
    await prisma.product.create({
      data: {
        id: book,
        slug: `demo-pay-${tag}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Demo pay ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1600,
        stock: 50,
      },
    });
  }, 60_000);

  beforeEach(() => {
    signedIn = false;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.giftCard.deleteMany({ where: { id: { in: giftCardIds } } });
      await prisma.cart.deleteMany({
        where: {
          OR: [{ userId }, { id: { in: carts } }, { items: { some: { productId: book } } }],
        },
      });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };
  const card = (number: string) => ({
    method: "card",
    card: { number, expMonth: 12, expYear: 2030, cvc: "123", holder: "Erika Mustermann" },
  });

  /** A cart with `copies` of the book: a guest's cookie, or the signed-in user's cart. */
  const cartWith = async (copies: number) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = signedIn ? "" : String(res.headers["set-cookie"]).split(";")[0]!;
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: book, quantity: copies })
      .expect(200);
    return cookie;
  };
  const checkout = async (cookie: string, extra: object = {}, status = 201) =>
    api()
      .post("/api/v1/checkout")
      .set("Cookie", cookie)
      .send({ email, shippingAddress: address, shippingMethod: "STANDARD", ...extra })
      .expect(status);
  const confirm = async (clientSecret: string, payment: object, status = 200) =>
    api().post("/api/v1/payments/demo/confirm").send({ clientSecret, payment }).expect(status);
  const orderRow = (id: string) =>
    prisma.order.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        paymentLabel: true,
        giftCardCents: true,
        stripePaymentIntentId: true,
      },
    });
  const until = async (check: () => Promise<boolean>) => {
    for (let i = 0; i < 50; i++) {
      if (await check()) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("timed out");
  };
  const buyGiftCard = async (amountCents: number) => {
    const res = await api()
      .post("/api/v1/gift-cards")
      .send({
        amountCents,
        recipientName: "Max",
        recipientEmail: email,
        senderName: "Erika",
        purchaserEmail: email,
        deliverOn: new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }),
        payment: card("4242 4242 4242 4242"),
      })
      .expect(200);
    const body = giftCardPurchaseResponseSchema.parse(res.body);
    expect(body.status).toBe("succeeded");
    giftCardIds.push(body.card!.giftCardId);
    return body.card!.code;
  };

  it("uses the demo provider without a Stripe key", () => {
    expect(app.get(PaymentGateway).provider).toBe("demo");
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
    const token = app.get(OrderPaymentService).invoiceToken(order.orderId);
    await api().get(`/api/v1/orders/${order.orderNumber}/invoice?token=${token}`).expect(409);

    expect(await app.get(PaymentJobs).capture(order.orderId)).toBe("captured");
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

  it("refuses a client secret the API didn't sign", async () => {
    const forged = `pi_demo_${"a".repeat(24)}_secret_${"b".repeat(32)}`;
    await confirm(forged, card("4242 4242 4242 4242"), 400);
  });

  it("★ promo codes reach the shipping only, with a clear message when they don't apply", async () => {
    const cookie = await cartWith(1); // €16: standard shipping €3.95
    const quote = (body: object) =>
      api().post("/api/v1/checkout/quote").set("Cookie", cookie).send(body).expect(200);

    const free = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "STANDARD", promoCode: " versandfrei " })).body,
    );
    expect(free.promo).toMatchObject({ code: "VERSANDFREI", shippingDiscountCents: 395 });
    expect(free.totals).toMatchObject({
      subtotalCents: 1600,
      shippingCents: 395,
      totalCents: 1600,
    });

    const wrong = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "EXPRESS", promoCode: "VERSANDFREI" })).body,
    );
    expect(wrong.promo).toBeNull();
    expect(wrong.promoError?.message).toContain("standard shipping only");
    const expired = checkoutQuoteSchema.parse(
      (await quote({ shippingMethod: "STANDARD", promoCode: "SOMMER2026" })).body,
    );
    expect(expired.promoError?.message).toContain("expired");

    // A code that doesn't apply stops the order instead of charging more than shown.
    await checkout(cookie, { shippingMethod: "EXPRESS", promoCode: "VERSANDFREI" }, 409);
    const order = checkoutResponseSchema.parse(
      (await checkout(cookie, { shippingMethod: "EXPRESS", promoCode: "EXPRESS50" })).body,
    );
    expect(order.totals).toMatchObject({
      subtotalCents: 1600, // the book's fixed price, untouched
      shippingCents: 795,
      shippingDiscountCents: 398,
      totalCents: 1997,
    });
  });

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
    await app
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
    const ledger = await prisma.giftCardTransaction.aggregate({
      where: { giftCardId: { in: giftCardIds } },
      _sum: { amountCents: true },
    });
    const cards = await prisma.giftCard.aggregate({
      where: { id: { in: giftCardIds } },
      _sum: { balanceCents: true },
    });
    expect(ledger._sum.amountCents).toBe(cards._sum.balanceCents);
  });

  it("★ store credit and saved payment methods for a signed-in reader", async () => {
    signedIn = true;
    const code = await buyGiftCard(500);
    const wallet = giftCardWalletSchema.parse(
      (await api().post("/api/v1/gift-cards/wallet").send({ code }).expect(200)).body,
    );
    expect(wallet.storeCreditCents).toBe(500);

    await cartWith(1);
    const quote = checkoutQuoteSchema.parse(
      (
        await api()
          .post("/api/v1/checkout/quote")
          .send({ shippingMethod: "STANDARD", useStoreCredit: true })
          .expect(200)
      ).body,
    );
    expect(quote.giftCards).toEqual([
      { last4: code.slice(-4), amountCents: 500, remainingCents: 0, source: "store_credit" },
    ]);
    expect(quote.amountDueCents).toBe(1495);

    const order = checkoutResponseSchema.parse((await checkout("", { useStoreCredit: true })).body);
    const saved = await confirm(order.clientSecret, { ...card("5555 5555 5555 4444"), save: true });
    expect(saved.body).toMatchObject({ status: "succeeded", paymentLabel: "Mastercard •••• 4444" });
    const methods = savedPaymentMethodsSchema.parse(
      (await api().get("/api/v1/payments/methods").expect(200)).body,
    ).methods;
    expect(methods).toMatchObject([{ type: "card", brand: "Mastercard", last4: "4444" }]);
    const row = await prisma.savedPaymentMethod.findFirstOrThrow({ where: { userId } });
    expect(JSON.stringify(row)).not.toContain("5555555555554444"); // never the number

    // The next order pays with it; then it's removed.
    await cartWith(1);
    const next = checkoutResponseSchema.parse((await checkout("")).body);
    const withSaved = await confirm(next.clientSecret, {
      method: "saved",
      savedMethodId: methods[0]!.id,
    });
    expect(withSaved.body).toMatchObject({ status: "succeeded" });
    const full = orderSchema.parse(
      (await api().get(`/api/v1/orders/${next.orderNumber}`).expect(200)).body,
    );
    expect(full.payment).toEqual({ method: "card", label: "Mastercard •••• 4444" });

    await api().delete(`/api/v1/payments/methods/${methods[0]!.id}`).expect(204);
    await api().delete(`/api/v1/payments/methods/${methods[0]!.id}`).expect(204); // idempotent
    expect((await api().get("/api/v1/payments/methods").expect(200)).body).toEqual({ methods: [] });
  });
});
