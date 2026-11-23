import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { hash } from "@node-rs/argon2";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { AccountService, LAST_ADMIN } from "../src/modules/users/account.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * Settings → name, password, delete account (contract account.*) over HTTP against the
 * real database: field errors, sessions after a password change, and what a deleted
 * account leaves behind on its orders.
 */
describe("account settings (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const withPassword = randomUUID();
  const googleOnly = randomUUID();
  const leaving = randomUUID();
  const orderId = randomUUID();
  const users = [withPassword, googleOnly, leaving];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.createMany({
      data: [
        {
          id: withPassword,
          email: `acc-${tag}-a@example.test`,
          name: "Ann",
          passwordHash: await hash("old-password-123"),
        },
        { id: googleOnly, email: `acc-${tag}-g@example.test`, name: "Gus" },
        { id: leaving, email: `acc-${tag}-l@example.test`, name: "Lea" },
      ],
    });
    await prisma.order.create({
      data: {
        id: orderId,
        number: testOrderNumber(orderId),
        userId: leaving,
        email: `acc-${tag}-l@example.test`,
        status: "DELIVERED",
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 65,
        totalCents: 1000,
        shippingAddress: {
          fullName: "Lea Muster",
          line1: "Hauptstr. 1",
          postalCode: "1010",
          city: "Wien",
          country: "AT",
        },
        billingAddress: {
          fullName: "Lea Muster",
          line1: "Bahnhofstr. 3",
          postalCode: "8001",
          city: "Zürich",
          country: "CH",
        },
        items: {
          create: {
            title: "Gift",
            authorNames: "",
            format: "PAPERBACK",
            isbn: testIsbn(),
            unitPriceCents: 1000,
            quantity: 1,
            vatRateBps: 700,
            isGift: true,
            giftMessage: "Happy birthday, Max!",
          },
        },
      },
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { id: orderId } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = null;
  });

  const api = () => request(app.getHttpServer());

  it("all of it needs a signed-in user", async () => {
    await api().patch("/api/v1/account/profile").send({ name: "X" }).expect(401);
    await api().post("/api/v1/account/password").send({ newPassword: "whatever-123" }).expect(401);
    await api().delete("/api/v1/account").send({ confirm: "DELETE" }).expect(401);
  });

  it("changes the name and answers with the updated profile", async () => {
    signedIn = withPassword;
    const res = await api()
      .patch("/api/v1/account/profile")
      .send({ name: "  Ann Lee " })
      .expect(200);
    expect(res.body).toMatchObject({ id: withPassword, name: "Ann Lee", hasPassword: true });
    await api().patch("/api/v1/account/profile").send({ name: "" }).expect(400);
  });

  it("password: needs the current one, then signs every session out and hands back a new one", async () => {
    signedIn = withPassword;
    const missing = await api()
      .post("/api/v1/account/password")
      .send({ newPassword: "new-password-456" })
      .expect(400);
    expect(missing.body).toMatchObject({
      details: { fieldErrors: { currentPassword: [expect.any(String)] } },
    });
    await api()
      .post("/api/v1/account/password")
      .send({ currentPassword: "wrong-password", newPassword: "new-password-456" })
      .expect(400);

    const res = await api()
      .post("/api/v1/account/password")
      .send({ currentPassword: "old-password-123", newPassword: "new-password-456" })
      .expect(204);
    expect(String(res.headers["set-cookie"])).toMatch(/refresh/i);

    const login = (password: string) =>
      api()
        .post("/api/v1/auth/login")
        .send({ email: `acc-${tag}-a@example.test`, password });
    await login("old-password-123").expect(401);
    await login("new-password-456").expect(200);
  });

  it("a Google-only account sets its first password without a current one", async () => {
    signedIn = googleOnly;
    await api()
      .post("/api/v1/account/password")
      .send({ newPassword: "first-password-1" })
      .expect(204);
    const me = await api().get("/api/v1/auth/me").expect(200);
    expect(me.body).toMatchObject({ hasPassword: true });
  });

  it("delete: needs DELETE typed, then the user is gone and their orders anonymized", async () => {
    signedIn = leaving;
    await api().delete("/api/v1/account").send({ confirm: "delete" }).expect(400);
    const res = await api().delete("/api/v1/account").send({ confirm: "DELETE" }).expect(204);
    expect(String(res.headers["set-cookie"])).toMatch(/refresh=;|Expires=Thu, 01 Jan 1970/i);

    expect(await prisma.user.findUnique({ where: { id: leaving } })).toBeNull();
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      select: {
        userId: true,
        email: true,
        shippingAddress: true,
        billingAddress: true,
        items: { select: { giftMessage: true } },
      },
    });
    expect(order.userId).toBeNull();
    expect(order.email).toBe(`deleted-${orderId}@deleted.invalid`);
    expect(order.shippingAddress).toEqual({
      fullName: "Deleted customer",
      line1: "Removed",
      postalCode: "0",
      city: "Removed",
      country: "AT",
    });
    // A separate billing address is anonymised the same way (CHECKLIST 25.7).
    expect(order.billingAddress).toEqual({
      fullName: "Deleted customer",
      line1: "Removed",
      postalCode: "0",
      city: "Removed",
      country: "CH",
    });
    expect(order.items).toEqual([{ giftMessage: null }]);
  });

  it("the last admin can't delete their account", async () => {
    const service = app.get(AccountService);
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
    // Only checkable without touching shared data when the database has exactly one admin.
    if (admins.length !== 1) return;
    await expect(service.delete(admins[0]!.id)).rejects.toThrow(LAST_ADMIN);
    expect(await prisma.user.count({ where: { id: admins[0]!.id } })).toBe(1);
  });
});
