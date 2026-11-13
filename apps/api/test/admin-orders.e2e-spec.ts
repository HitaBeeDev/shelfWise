import { randomUUID } from "node:crypto";

import { type INestApplication, UnauthorizedException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { orderSchema, type OrderStatus } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { AdminGuard } from "../src/common/admin.guard.js";
import { loadConfig } from "../src/config/config.module.js";
import { PaymentGateway } from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";

type ApiErrorBody = { message: string };

/**
 * ★ `PATCH /admin/orders/:id/status` (CHECKLIST 14.4) over HTTP against Postgres. The
 * admin guard is replaced by a switch until Phase 10's RolesGuard; Stripe, email and the
 * cache by recorders.
 */
describe("PATCH /admin/orders/:id/status (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `admin-orders-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  let admin = true;
  const stripe: string[] = [];
  let stripeDown = false;
  const emails: [string, string][] = [];

  beforeAll(async () => {
    const record = (what: string) => (paymentIntentId: string) => {
      if (stripeDown) return Promise.reject(new Error("Stripe unreachable"));
      stripe.push(`${what} ${paymentIntentId}`);
      return Promise.resolve();
    };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(AdminGuard)
      .useValue({
        canActivate: () => {
          if (!admin) throw new UnauthorizedException("Sign in as an admin.");
          return true;
        },
      })
      .overrideProvider(PaymentGateway)
      .useValue({ refund: record("refund"), cancelAuthorization: record("release") })
      .overrideProvider(EmailQueue)
      .useValue({
        enqueue: (name: string, orderId: string) => {
          emails.push([name, orderId]);
          return Promise.resolve();
        },
      })
      .overrideProvider(CacheInvalidationService)
      .useValue({ invalidate: () => Promise.resolve() })
      .compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `admin-orders-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.product.create({
      data: {
        id: book,
        slug: `admin-orders-${tag}`,
        isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
        workId,
        genreId,
        title: `Admin orders ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 10,
      },
    });
  }, 60_000);

  beforeEach(() => {
    admin = true;
    stripe.length = 0;
    stripeDown = false;
    emails.length = 0;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const patch = (id: string, body: object) =>
    api().patch(`/api/v1/admin/orders/${id}/status`).send(body);
  let serial = Math.floor(Math.random() * 900_000);

  /** An order for 2 copies of the book, in `status`, with its PaymentIntent. */
  const orderIn = async (status: OrderStatus) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: `SW-1998-${String(++serial % 1_000_000).padStart(6, "0")}`,
        email,
        status,
        authorizedAt: status === "PENDING" ? null : new Date(),
        subtotalCents: 2598,
        shippingCents: 0,
        vatCents: 170,
        totalCents: 2598,
        shippingAddress: {
          fullName: "A B",
          line1: "Str. 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
        stripePaymentIntentId: `pi_${id}`,
        items: {
          create: {
            productId: book,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 2,
            vatRateBps: 700,
          },
        },
      },
    });
    return id;
  };
  const row = (id: string) =>
    prisma.order.findUniqueOrThrow({
      where: { id },
      select: { status: true, cancelReason: true, trackingNumber: true },
    });
  const stock = async () =>
    (await prisma.product.findUniqueOrThrow({ where: { id: book }, select: { stock: true } }))
      .stock;

  it("is refused without an admin", async () => {
    const id = await orderIn("PAID");
    admin = false;
    await patch(id, { action: "FULFIL" }).expect(401);
    expect((await row(id)).status).toBe("PAID");
  });

  it("fulfils, ships with a tracking number (and queues the email), delivers", async () => {
    const id = await orderIn("PAID");
    const fulfilled = orderSchema.parse((await patch(id, { action: "FULFIL" }).expect(200)).body);
    expect(fulfilled.status).toBe("FULFILLED");

    const noTracking = await patch(id, { action: "SHIP" }).expect(400);
    expect(JSON.stringify(noTracking.body)).toContain("trackingNumber");
    const shipped = orderSchema.parse(
      (await patch(id, { action: "SHIP", trackingNumber: " 00340434161094042557 " }).expect(200))
        .body,
    );
    expect(shipped).toMatchObject({ status: "SHIPPED", trackingNumber: "00340434161094042557" });
    expect(emails).toEqual([["order-shipped", id]]);

    const delivered = orderSchema.parse((await patch(id, { action: "DELIVER" }).expect(200)).body);
    expect(delivered.status).toBe("DELIVERED");
    expect(delivered.history.map((h) => h.status)).toEqual(["FULFILLED", "SHIPPED", "DELIVERED"]);
    expect(stripe).toEqual([]); // no money moves on fulfilment
  });

  it("★ answers 409 for an action the status doesn't allow, and changes nothing", async () => {
    const cases: [OrderStatus, object, string][] = [
      ["PENDING", { action: "FULFIL" }, "An order that is PENDING can't be fulfilled."],
      ["AUTHORIZED", { action: "FULFIL" }, "An order that is AUTHORIZED can't be fulfilled."],
      [
        "PAID",
        { action: "SHIP", trackingNumber: "123" },
        "An order that is PAID can't be shipped.",
      ],
      [
        "SHIPPED",
        { action: "CANCEL", reason: "ADMIN" },
        "An order that is SHIPPED can't be cancelled.",
      ],
      [
        "REFUNDED",
        { action: "CANCEL", reason: "ADMIN" },
        "An order that is REFUNDED can't be cancelled.",
      ],
    ];
    for (const [status, body, message] of cases) {
      const id = await orderIn(status);
      const res = await patch(id, body).expect(409);
      expect((res.body as ApiErrorBody).message).toBe(message);
      expect((await row(id)).status).toBe(status);
    }
    expect(stripe).toEqual([]);
  });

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
    stripeDown = true;
    const res = await patch(id, { action: "CANCEL", reason: "ADMIN" }).expect(502);
    // Like every 5xx, the generic message (exception filter); 502 tells the UI to retry.
    expect((res.body as ApiErrorBody).message).toBe(
      "Something went wrong on our side. Please try again.",
    );
    expect((await row(id)).status).toBe("PAID");
    expect(await stock()).toBe(before);
  });

  it("answers 404 for an unknown or malformed id, and 400 for an unknown action", async () => {
    await patch(randomUUID(), { action: "FULFIL" }).expect(404);
    await patch("not-an-id", { action: "FULFIL" }).expect(404);
    await patch(await orderIn("PAID"), { action: "TELEPORT" }).expect(400);
  });
});
