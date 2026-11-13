import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { checkoutResponseSchema, orderStatusResponseSchema } from "@shelfwise/shared";
import type { NextFunction, Request, Response } from "express";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * ★ `GET /orders/:number/status` (CHECKLIST 14.2 "never trust the client redirect"): the
 * confirmation page's only source of truth, readable by the order's owner alone.
 */
describe("GET /orders/:number/status (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `status-${tag}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const users = [randomUUID(), randomUUID()];
  const carts: string[] = [];
  let signedInAs: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PaymentGateway)
      .useValue({
        authorize: (req: AuthorizationRequest) =>
          Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "s" }),
      })
      .compile();
    app = module.createNestApplication();
    app.use((req: Request, _res: Response, next: NextFunction) => {
      if (signedInAs) Object.assign(req, { user: { id: signedInAs, role: "CUSTOMER" } });
      next();
    });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `status-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [i, id] of users.entries()) {
      await prisma.user.create({
        data: { id, email: `status-${tag}-${i}@example.test`, name: "U" },
      });
    }
    await prisma.product.create({
      data: {
        id: book,
        slug: `status-${tag}`,
        isbn: `978${String(Math.floor(Math.random() * 1e10)).padStart(10, "0")}`,
        workId,
        genreId,
        title: `Status ${tag}`,
        authorNames: "Test Author",
        description: "A test book.",
        publisher: "Test",
        format: "PAPERBACK",
        language: "de",
        pages: 200,
        publishedYear: 2020,
        priceCents: 1299,
        stock: 50,
      },
    });
  }, 60_000);

  afterEach(() => {
    signedInAs = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({
        where: { OR: [{ id: { in: carts } }, { userId: { in: users } }] },
      });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const withCookie = <T extends request.Test>(req: T, cookie?: string) =>
    cookie ? req.set("Cookie", cookie) : req;

  /** Adds the book and checks out; returns the order number and the cookie used (if any). */
  const checkout = async (cookie?: string) => {
    let jar = cookie;
    if (!signedInAs && !jar) {
      const res = await api().get("/api/v1/cart").expect(200);
      carts.push((res.body as { id: string }).id);
      jar = String(res.headers["set-cookie"]).split(";")[0]!;
    }
    await withCookie(api().post("/api/v1/cart/items"), jar).send({ productId: book }).expect(200);
    const body = checkoutResponseSchema.parse(
      (
        await withCookie(api().post("/api/v1/checkout"), jar)
          .send({
            email,
            shippingMethod: "STANDARD",
            shippingAddress: {
              fullName: "E M",
              line1: "Str. 1",
              postalCode: "10115",
              city: "Berlin",
            },
          })
          .expect(201)
      ).body,
    );
    return { number: body.orderNumber, orderId: body.orderId, cookie: jar };
  };
  const statusOf = (number: string, cookie?: string, query = "") =>
    withCookie(api().get(`/api/v1/orders/${number}/status${query}`), cookie);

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
    await prisma.order.update({ where: { id: orderId }, data: { status: "PAID" } }); // the webhook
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
    signedInAs = users[1]!; // a signed-in stranger
    await statusOf(number).expect(404);
  });

  it("shows a signed-in customer their own order, from any device", async () => {
    signedInAs = users[0]!;
    const { number } = await checkout();
    expect((await statusOf(number).expect(200)).body).toMatchObject({ number, status: "PENDING" });
    signedInAs = users[1]!;
    await statusOf(number).expect(404);
  });
});
