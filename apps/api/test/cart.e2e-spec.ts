import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cartSchema } from "@shelfwise/shared";
import type { NextFunction, Request, Response } from "express";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { CartService } from "../src/modules/cart/cart.service.js";
import { hashGuestToken, verifyGuestCookie } from "../src/modules/cart/guest-cookie.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * The server cart (CHECKLIST 13): guest carts by signed cookie, user carts by user id.
 * Real Postgres; fixtures are made up and removed afterwards.
 */
describe("cart ownership (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const secret = loadConfig().env.COOKIE_SECRET;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const userId = randomUUID();
  const products = { plenty: randomUUID(), few: randomUUID(), gone: randomUUID() };
  /** Set by the stand-in for Phase 10's guard: the next request is signed in as this. */
  let signedInAs: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    // Phase 10's JWT guard will set req.user; until then a test middleware does.
    app.use((req: Request, _res: Response, next: NextFunction) => {
      if (signedInAs) Object.assign(req, { user: { id: signedInAs, role: "CUSTOMER" } });
      next();
    });
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `cart-${tag}`, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    await prisma.user.create({
      data: { id: userId, email: `cart-${tag}@example.test`, name: "Cart Test" },
    });
    const make = (id: string, name: string, stock: number, isActive = true) =>
      prisma.product.create({
        data: {
          id,
          slug: `cart-${tag}-${name}`,
          isbn: randomUUID().replaceAll("-", "").slice(0, 13),
          workId,
          genreId,
          title: `Cart ${name} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock,
          isActive,
        },
      });
    await make(products.plenty, "plenty", 10);
    await make(products.few, "few", 2);
    await make(products.gone, "gone", 5, false);
  }, 60_000);

  afterEach(() => {
    signedInAs = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.cart.deleteMany({
        where: {
          OR: [{ userId }, { items: { some: { productId: { in: Object.values(products) } } } }],
        },
      });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(products) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const createdCarts: string[] = [];
  afterAll(async () => {
    if (prisma) await prisma.cart.deleteMany({ where: { id: { in: createdCarts } } });
  });

  const getCart = async (cookie?: string) => {
    const req = request(app.getHttpServer()).get("/api/v1/cart");
    const res = await (cookie ? req.set("Cookie", cookie) : req).expect(200);
    const cart = cartSchema.parse(res.body);
    createdCarts.push(cart.id);
    const setCookie = ([] as string[]).concat(res.headers["set-cookie"] ?? []);
    const cartCookie = setCookie.find((c) => c.startsWith("sw_cart="));
    return { cart, cartCookie, pair: cartCookie?.split(";")[0] };
  };

  it("gives a new guest an empty cart and a signed, httpOnly, API-scoped cookie", async () => {
    const { cart, cartCookie, pair } = await getCart();
    expect(cart).toMatchObject({ items: [], itemCount: 0, subtotalCents: 0 });
    expect(cartCookie).toMatch(/HttpOnly/i);
    expect(cartCookie).toMatch(/SameSite=Lax/i);
    expect(cartCookie).toMatch(/Path=\/api\/v1/);
    expect(cartCookie).toMatch(/Max-Age=2592000/);
    // Only the token's hash is stored, never the token or the cookie.
    const token = verifyGuestCookie(decodeURIComponent(pair!.split("=")[1]!), secret);
    expect(token).not.toBeNull();
    const row = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
    expect(row).toMatchObject({ userId: null, guestTokenHash: hashGuestToken(token!) });
  });

  it("finds the same guest cart again from the cookie, and renews the cookie", async () => {
    const first = await getCart();
    const again = await getCart(first.pair);
    expect(again.cart.id).toBe(first.cart.id);
    expect(again.pair).toBe(first.pair);
  });

  it("refuses an edited or forged cookie and starts a new cart instead", async () => {
    const first = await getCart();
    const [name, value] = first.pair!.split("=");
    const [token] = decodeURIComponent(value!).split(".");
    for (const forged of [
      `${name}=${token}.${"A".repeat(43)}`,
      `${name}=${token}`,
      `${name}=junk`,
    ]) {
      const next = await getCart(forged);
      expect(next.cart.id).not.toBe(first.cart.id);
      expect(next.pair).not.toBe(first.pair);
    }
  });

  it("prices from the database on every read and flags what changed", async () => {
    const { cart, pair } = await getCart();
    await prisma.cartItem.createMany({
      data: [
        { cartId: cart.id, productId: products.plenty, quantity: 2 },
        { cartId: cart.id, productId: products.few, quantity: 5 }, // only 2 left
        { cartId: cart.id, productId: products.gone, quantity: 1 }, // deactivated
      ],
    });
    await prisma.product.update({ where: { id: products.plenty }, data: { priceCents: 1499 } });
    const { cart: read } = await getCart(pair);
    expect(read.items.map((i) => [i.product.id, i.quantity, i.notice, i.lineTotalCents])).toEqual([
      [products.plenty, 2, null, 2 * 1499],
      [products.few, 2, "QUANTITY_REDUCED", 2 * 1299],
      [products.gone, 1, "OUT_OF_STOCK", 0],
    ]);
    expect(read.itemCount).toBe(4);
    expect(read.subtotalCents).toBe(2 * 1499 + 2 * 1299);
    // The lowered quantity is stored: the cart in the database stays true.
    const few = await prisma.cartItem.findFirstOrThrow({
      where: { cartId: cart.id, productId: products.few },
    });
    expect(few.quantity).toBe(2);
  });

  it("uses a signed-in user's own cart, ignoring any guest cookie, on any device", async () => {
    const guest = await getCart();
    signedInAs = userId;
    const mine = await getCart(guest.pair);
    expect(mine.cart.id).not.toBe(guest.cart.id);
    expect(mine.cartCookie).toBeUndefined(); // no guest cookie for a user
    const otherDevice = await getCart();
    expect(otherDevice.cart.id).toBe(mine.cart.id);
    const row = await prisma.cart.findUniqueOrThrow({ where: { id: mine.cart.id } });
    expect(row).toMatchObject({ userId, guestTokenHash: null });
  });

  it("creates exactly one cart when a user's first requests arrive together", async () => {
    await prisma.cart.deleteMany({ where: { userId } });
    const carts = app.get(CartService);
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => carts.resolve({ kind: "user", userId })),
    );
    const ids = results.flatMap((r) => (r.status === "fulfilled" ? [r.value.cart.id] : []));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(1);
    expect(await prisma.cart.count({ where: { userId } })).toBe(1);
  });
});
