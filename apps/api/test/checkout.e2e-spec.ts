import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  type ApiErrorBody,
  checkoutResponseSchema,
  orderNumberSchema,
  orderTotals,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AdminEvents } from "../src/modules/events/admin-events.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
  PaymentsNotConfiguredException,
} from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ `POST /checkout` (CHECKLIST 14.1) against Postgres. Stripe is replaced by a fake
 * gateway that records what it was asked: no test calls Stripe.
 */
describe("POST /checkout (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `checkout-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const books = { a: randomUUID(), b: randomUUID(), c: randomUUID() };
  let signedInUser: string | null = null;

  /** The fake Stripe: records every authorisation, fails when told to. */
  const gateway = {
    calls: [] as AuthorizationRequest[],
    fail: null as Error | null,
    authorize(req: AuthorizationRequest) {
      this.calls.push(req);
      if (this.fail) return Promise.reject(this.fail);
      return Promise.resolve({
        paymentIntentId: `pi_test_${req.orderId}`,
        clientSecret: `pi_test_${req.orderId}_secret_x`,
      });
    },
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue(gateway)
      .compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `checkout-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({ data: { id: userId, email, name: "Checkout Test" } });
    const make = (id: string, name: string, priceCents: number, stock: number) =>
      prisma.product.create({
        data: {
          id,
          slug: `checkout-${tag}-${name}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Checkout ${name} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents,
          stock,
        },
      });
    await make(books.a, "a", 1299, 10);
    await make(books.b, "b", 2400, 10);
    await make(books.c, "c", 899, 1);
  }, 60_000);

  beforeEach(async () => {
    gateway.calls = [];
    gateway.fail = null;
    signedInUser = null;
    await prisma.product.update({ where: { id: books.a }, data: { priceCents: 1299, stock: 10 } });
    await prisma.product.update({ where: { id: books.c }, data: { stock: 1, isActive: true } });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({
        where: {
          OR: [{ userId }, { items: { some: { productId: { in: Object.values(books) } } } }],
        },
      });
      await prisma.cart.deleteMany({ where: { id: { in: carts } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const carts: string[] = [];
  const address = {
    fullName: "Erika Mustermann",
    line1: "Musterstraße 1",
    postalCode: "10115",
    city: "Berlin",
    country: "DE",
  };
  const input = { email, shippingAddress: address, shippingMethod: "STANDARD" as const };

  /** A guest whose cart holds these books (added through the real cart API). */
  const guestWith = async (lines: [string, number][]) => {
    const res = await api().get("/api/v1/cart").expect(200);
    carts.push((res.body as { id: string }).id);
    const cookie = String(res.headers["set-cookie"]).split(";")[0]!;
    for (const [productId, quantity] of lines) {
      await api()
        .post("/api/v1/cart/items")
        .set("Cookie", cookie)
        .send({ productId, quantity })
        .expect(200);
    }
    return cookie;
  };
  const checkout = (cookie: string | null, body: object = input) => {
    const req = api().post("/api/v1/checkout");
    return (cookie ? req.set("Cookie", cookie) : req).send(body);
  };
  const ordersFor = () => prisma.order.count({ where: { email } });

  it("creates a PENDING order with frozen lines and 7% VAT, and starts the payment", async () => {
    const cookie = await guestWith([
      [books.a, 2],
      [books.b, 1],
    ]);
    const res = await checkout(cookie).expect(201);
    const body = checkoutResponseSchema.parse(res.body);
    const subtotal = 2 * 1299 + 2400;
    expect(body.totals).toEqual(orderTotals(subtotal, "STANDARD"));
    expect(body.totals).toEqual({
      subtotalCents: 4998,
      shippingCents: 0, // free from €25
      shippingDiscountCents: 0, // no promo code
      vatCents: 327, // 4998 × 7 / 107, rounded
      totalCents: 4998,
      giftCardCents: 0, // no gift cards
    });
    expect(orderNumberSchema.safeParse(body.orderNumber).success).toBe(true);
    expect(body.clientSecret).toBe(`pi_test_${body.orderId}_secret_x`);
    expect(gateway.calls).toEqual([{ orderId: body.orderId, amountCents: 4998, email }]);

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: body.orderId },
      include: { items: { orderBy: { title: "asc" } }, statusEvents: true },
    });
    // The timeline starts with checkout; later steps come from transitionOrder().
    expect(order.statusEvents.map((e) => [e.status, e.at.getTime()])).toEqual([
      ["PENDING", order.createdAt.getTime()],
    ]);
    expect(order).toMatchObject({
      number: body.orderNumber,
      status: "PENDING",
      userId: null,
      email,
      subtotalCents: 4998,
      shippingCents: 0,
      vatCents: 327,
      totalCents: 4998,
      currency: "EUR",
      shippingMethod: "STANDARD",
      shippingAddress: address,
      stripePaymentIntentId: `pi_test_${body.orderId}`,
      cartItemsRemovedAt: null,
    });
    expect(order.cartId).not.toBeNull();
    expect(
      order.items.map((i) => [i.productId, i.unitPriceCents, i.quantity, i.vatRateBps]),
    ).toEqual([
      [books.a, 1299, 2, 700],
      [books.b, 2400, 1, 700],
    ]);
    // The cart is untouched: only the payment webhook takes the bought books out.
    const cart = await api().get("/api/v1/cart").set("Cookie", cookie).expect(200);
    expect((cart.body as { itemCount: number }).itemCount).toBe(3);
  });

  it("copies each line's gift options to the order, free of charge", async () => {
    const cookie = await guestWith([[books.b, 1]]);
    await api()
      .post("/api/v1/cart/items")
      .set("Cookie", cookie)
      .send({ productId: books.a, quantity: 1, gift: { message: "Für Oma" } })
      .expect(200);
    const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    expect(body.totals.subtotalCents).toBe(1299 + 2400); // no charge for wrapping
    const items = await prisma.orderItem.findMany({
      where: { orderId: body.orderId },
      select: { productId: true, isGift: true, giftMessage: true },
    });
    expect(Object.fromEntries(items.map((i) => [i.productId, [i.isGift, i.giftMessage]]))).toEqual({
      [books.a]: [true, "Für Oma"],
      [books.b]: [false, null],
    });
  });

  it("★ keeps a separate billing address; one equal to the shipping address is stored as none", async () => {
    const billing = {
      fullName: "Max Käufer",
      line1: "Ringstraße 2",
      postalCode: "1010",
      city: "Wien",
      country: "AT",
    };
    const billed = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: billing,
    }).expect(201);
    const id = checkoutResponseSchema.parse(billed.body).orderId;
    expect((await prisma.order.findUniqueOrThrow({ where: { id } })).billingAddress).toEqual(
      billing,
    );

    const same = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: { ...address, fullName: ` ${address.fullName.toUpperCase()} ` },
    }).expect(201);
    const sameId = checkoutResponseSchema.parse(same.body).orderId;
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: sameId } })).billingAddress,
    ).toBeNull();

    await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      billingAddress: { ...billing, country: "FR" },
    }).expect(400);
  });

  it("★ delivers to a Packstation (demo): the address follows the point; notes only at home", async () => {
    const point = { type: "PACKSTATION", number: "123", postNumber: "12345678" };
    const res = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      // Whatever street the client sends, the address comes from the point.
      shippingAddress: { ...address, line1: "Somewhere 1" },
      deliveryPoint: point,
      deliveryNote: "Ring twice",
    }).expect(201);
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: checkoutResponseSchema.parse(res.body).orderId },
    });
    expect(order).toMatchObject({
      deliveryPoint: point,
      deliveryNote: null,
      shippingAddress: {
        fullName: address.fullName,
        line1: "Packstation 123",
        line2: "Postnummer 12345678",
        postalCode: address.postalCode,
        city: address.city,
        country: "DE",
      },
    });

    const home = await checkout(await guestWith([[books.a, 1]]), {
      ...input,
      deliveryNote: "  Leave it with the neighbour at no. 5  ",
    }).expect(201);
    expect(
      (
        await prisma.order.findUniqueOrThrow({
          where: { id: checkoutResponseSchema.parse(home.body).orderId },
        })
      ).deliveryNote,
    ).toBe("Leave it with the neighbour at no. 5");

    const cookie = await guestWith([[books.a, 1]]);
    await checkout(cookie, { ...input, deliveryPoint: point, shippingMethod: "EXPRESS" }).expect(
      400,
    );
    await checkout(cookie, {
      ...input,
      shippingAddress: { ...address, country: "AT" },
      deliveryPoint: point,
    }).expect(400);
    await checkout(cookie, { ...input, deliveryPoint: { ...point, postNumber: "12" } }).expect(400);
    await checkout(cookie, { ...input, deliveryNote: "x".repeat(201) }).expect(400);
  });

  it("★ can't be talked into another total by a tampered body", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    const honest = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const tampered = checkoutResponseSchema.parse(
      (
        await checkout(cookie, {
          ...input,
          totalCents: 1,
          subtotalCents: 1,
          shippingCents: 0,
          vatCents: 0,
          amount: 1,
          currency: "usd",
          priceCents: 1,
          discount: 100,
          couponCode: "FREE",
          items: [{ productId: books.a, quantity: 1, unitPriceCents: 1 }],
          totals: { totalCents: 1 },
        }).expect(201)
      ).body,
    );
    expect(honest.totals).toEqual(orderTotals(1299, "STANDARD")); // 12,99 € + 3,95 € shipping
    expect(tampered.totals).toEqual(honest.totals);
    expect(gateway.calls.map((c) => c.amountCents)).toEqual([
      honest.totals.totalCents,
      honest.totals.totalCents,
    ]);
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: tampered.orderId },
      include: { items: true },
    });
    expect(order.totalCents).toBe(honest.totals.totalCents);
    expect(order.items.map((i) => i.unitPriceCents)).toEqual([1299]);
  });

  it("prices from the book at checkout time, not from when it was added to the cart", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    await prisma.product.update({ where: { id: books.a }, data: { priceCents: 1499 } });
    const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    expect(body.totals.subtotalCents).toBe(1499);
  });

  it("charges express shipping when chosen, from the server's table", async () => {
    const cookie = await guestWith([[books.b, 2]]);
    const body = checkoutResponseSchema.parse(
      (await checkout(cookie, { ...input, shippingMethod: "EXPRESS" }).expect(201)).body,
    );
    expect(body.totals).toEqual(orderTotals(4800, "EXPRESS"));
    expect(body.totals.shippingCents).toBe(795);
  });

  it("refuses an empty or missing cart, sold-out books and too few copies, creating nothing", async () => {
    const before = await ordersFor();
    const noCart = await checkout(null).expect(400);
    expect((noCart.body as ApiErrorBody).message).toBe("Your cart is empty.");
    const empty = await guestWith([]);
    await checkout(empty).expect(400);

    const soldOut = await guestWith([[books.c, 1]]);
    await prisma.product.update({ where: { id: books.c }, data: { stock: 0 } });
    const soldOutRes = await checkout(soldOut).expect(409);
    expect((soldOutRes.body as ApiErrorBody).message).toMatch(/^Sold out: Checkout c /);

    await prisma.product.update({ where: { id: books.c }, data: { stock: 1 } });
    const short = await guestWith([[books.a, 5]]);
    await prisma.product.update({ where: { id: books.a }, data: { stock: 3 } });
    // The cart read would lower 5 → 3; checkout must not order 5 either.
    const shortRes = await checkout(short).expect(409);
    expect((shortRes.body as ApiErrorBody).message).toMatch(/^Not enough stock for: Checkout a /);

    expect(await ordersFor()).toBe(before);
    expect(gateway.calls).toEqual([]);
  });

  it("validates the address and shipping method", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    await checkout(cookie, { ...input, shippingAddress: { ...address, country: "FR" } }).expect(
      400,
    );
    await checkout(cookie, { ...input, shippingMethod: "DRONE" }).expect(400);
    await checkout(cookie, { ...input, email: "not-an-email" }).expect(400);
    expect(gateway.calls).toEqual([]);
  });

  it("★ tells the admin feed about the order (order.created) once its payment has started", async () => {
    const publish = vi.spyOn(app.get(AdminEvents), "publish");
    try {
      const cookie = await guestWith([
        [books.a, 2],
        [books.b, 1],
      ]);
      const body = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
      const order = await prisma.order.findUniqueOrThrow({ where: { id: body.orderId } });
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

  it("links a signed-in customer's order to their account", async () => {
    signedInUser = userId;
    await api().post("/api/v1/cart/items").send({ productId: books.b, quantity: 1 }).expect(200);
    const body = checkoutResponseSchema.parse((await checkout(null).expect(201)).body);
    const order = await prisma.order.findUniqueOrThrow({ where: { id: body.orderId } });
    expect(order.userId).toBe(userId);
  });

  it("numbers orders upwards, never reusing one", async () => {
    const cookie = await guestWith([[books.a, 1]]);
    const first = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const second = checkoutResponseSchema.parse((await checkout(cookie).expect(201)).body);
    const counter = (n: string) => Number(n.slice(-6));
    expect(counter(second.orderNumber)).toBeGreaterThan(counter(first.orderNumber));
  });
});
