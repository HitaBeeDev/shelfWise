import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { type ApiErrorBody, type Cart, cartSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { CartService } from "../src/modules/cart/cart.service.js";
import { GuestCartRetentionService } from "../src/modules/cart/guest-cart-retention.service.js";
import { hashGuestToken, verifyGuestCookie } from "../src/modules/cart/guest-cookie.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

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
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    // A real access token for the signed-in user; the API's guard sets req.user from it.
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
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
          isbn: testIsbn(),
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
    signedInUser = null;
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

  it("uses a signed-in user's own cart on any device, and clears the guest cookie", async () => {
    const guest = await getCart();
    signedInUser = userId;
    const mine = await getCart(guest.pair);
    expect(mine.cart.id).not.toBe(guest.cart.id);
    expect(mine.cartCookie).toMatch(/^sw_cart=;.*Expires=Thu, 01 Jan 1970/); // cleared
    const otherDevice = await getCart();
    expect(otherDevice.cartCookie).toBeUndefined(); // no guest cookie for a user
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

  describe("merge on login", () => {
    /** A guest cart with these lines, and its cookie. */
    const guestWith = async (lines: [string, number][]) => {
      signedInUser = null;
      const { cart, pair } = await getCart();
      await prisma.cartItem.createMany({
        data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
      });
      return { guestCartId: cart.id, pair: pair! };
    };
    const userCartWith = async (lines: [string, number][]) => {
      await prisma.cart.deleteMany({ where: { userId } });
      const cart = await prisma.cart.create({ data: { userId }, select: { id: true } });
      await prisma.cartItem.createMany({
        data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
      });
    };
    const userLines = async () =>
      Object.fromEntries(
        (
          await prisma.cartItem.findMany({
            where: { cart: { userId } },
            select: { productId: true, quantity: true },
          })
        ).map((l) => [l.productId, l.quantity]),
      );

    beforeEach(async () => {
      await prisma.product.update({
        where: { id: products.plenty },
        data: { stock: 10, priceCents: 1299 },
      });
      await prisma.product.update({ where: { id: products.few }, data: { stock: 2 } });
    });

    it("sums quantities, caps them by stock, skips sold-out books, deletes the guest cart", async () => {
      const { plenty, few, gone } = products;
      await userCartWith([
        [plenty, 3],
        [few, 1],
      ]);
      const { guestCartId, pair } = await guestWith([
        [plenty, 4], // 3 + 4 = 7, stock 10
        [few, 2], // 1 + 2 = 3, stock 2 → 2
        [gone, 1], // deactivated: not added
      ]);
      signedInUser = userId;
      const { cart, cartCookie } = await getCart(pair);
      expect(cartCookie).toMatch(/^sw_cart=;/); // cleared
      expect(Object.fromEntries(cart.items.map((i) => [i.product.id, i.quantity]))).toEqual({
        [plenty]: 7,
        [few]: 2,
      });
      expect(await prisma.cart.findUnique({ where: { id: guestCartId } })).toBeNull();
    });

    it("brings gift options chosen as a guest along, unless the user already chose some", async () => {
      const { plenty, few } = products;
      await userCartWith([
        [plenty, 1],
        [few, 1],
      ]);
      await prisma.cartItem.updateMany({
        where: { cart: { userId }, productId: few },
        data: { isGift: true, giftMessage: "mine" },
      });
      const { guestCartId, pair } = await guestWith([
        [plenty, 1],
        [few, 1],
      ]);
      await prisma.cartItem.updateMany({
        where: { cartId: guestCartId },
        data: { isGift: true, giftMessage: "from the guest" },
      });
      signedInUser = userId;
      const { cart } = await getCart(pair);
      expect(Object.fromEntries(cart.items.map((i) => [i.product.id, i.gift]))).toEqual({
        [plenty]: { message: "from the guest" },
        [few]: { message: "mine" },
      });
    });

    it("adds books only the guest had, capped by stock", async () => {
      const { plenty, few } = products;
      await userCartWith([]);
      const { pair } = await guestWith([
        [plenty, 2],
        [few, 5],
      ]);
      signedInUser = userId;
      await getCart(pair);
      expect(await userLines()).toEqual({ [plenty]: 2, [few]: 2 });
    });

    it("merges once: the same cookie again, or twice at the same moment, adds nothing more", async () => {
      const { plenty } = products;
      await userCartWith([[plenty, 1]]);
      const { pair } = await guestWith([[plenty, 2]]);
      const token = verifyGuestCookie(decodeURIComponent(pair.split("=")[1]!), secret)!;
      const carts = app.get(CartService);
      const merged = await Promise.all([
        carts.mergeGuestCart(userId, token),
        carts.mergeGuestCart(userId, token),
      ]);
      expect(merged.filter(Boolean)).toHaveLength(1);
      signedInUser = userId;
      await getCart(pair); // a stale cookie after the merge
      expect(await userLines()).toEqual({ [plenty]: 3 });
    });

    it("never merges a forged cookie, but still clears it", async () => {
      const { plenty } = products;
      await userCartWith([]);
      const { guestCartId, pair } = await guestWith([[plenty, 2]]);
      const [name, value] = pair.split("=");
      const [token] = decodeURIComponent(value!).split(".");
      signedInUser = userId;
      const { cartCookie } = await getCart(`${name}=${token}.${"A".repeat(43)}`);
      expect(cartCookie).toMatch(/^sw_cart=;/);
      expect(await userLines()).toEqual({});
      expect(await prisma.cart.findUnique({ where: { id: guestCartId } })).not.toBeNull();
    });
  });

  describe("30-day cleanup (privacy promise)", () => {
    const DAY = 24 * 60 * 60 * 1000;
    const age = (id: string, days: number) =>
      prisma.cart.update({
        where: { id },
        data: { updatedAt: new Date(Date.now() - days * DAY) },
        select: { id: true },
      });

    it("deletes guest carts unused for 30 days, keeps newer ones and users' carts", async () => {
      const old = (await getCart()).cart.id;
      const recent = (await getCart()).cart.id;
      await prisma.cartItem.create({ data: { cartId: old, productId: products.plenty } });
      await prisma.cart.deleteMany({ where: { userId } });
      const user = await prisma.cart.create({ data: { userId }, select: { id: true } });
      await age(old, 31);
      await age(recent, 29);
      await age(user.id, 400);
      await app.get(GuestCartRetentionService).purge();
      expect(await prisma.cart.findUnique({ where: { id: old } })).toBeNull();
      expect(await prisma.cartItem.count({ where: { cartId: old } })).toBe(0);
      expect(await prisma.cart.findUnique({ where: { id: recent } })).not.toBeNull();
      expect(await prisma.cart.findUnique({ where: { id: user.id } })).not.toBeNull();
    });

    it("counts reading a guest cart as use, so a cart that is only looked at survives", async () => {
      const { cart, pair } = await getCart();
      await age(cart.id, 29);
      await getCart(pair);
      const { updatedAt } = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
      expect(Date.now() - updatedAt.getTime()).toBeLessThan(60_000);
    });

    it("starts a fresh cart and cookie once the old one was deleted", async () => {
      const { cart, pair } = await getCart();
      await age(cart.id, 31);
      await app.get(GuestCartRetentionService).purge();
      const next = await getCart(pair);
      expect(next.cart.id).not.toBe(cart.id);
      expect(next.cart.items).toEqual([]);
      expect(next.pair).not.toBe(pair);
    });
  });

  describe("endpoints", () => {
    const api = () => request(app.getHttpServer());
    /** A fresh guest: its cookie, and helpers bound to it. */
    const guest = async () => {
      const { pair } = await getCart();
      const send = (method: "post" | "patch" | "delete", path: string, body?: object) => {
        const req = api()[method](`/api/v1/cart${path}`).set("Cookie", pair!);
        return body ? req.send(body) : req;
      };
      return {
        pair: pair!,
        add: (productId: string, quantity?: number, extra: object = {}) =>
          send("post", "/items", {
            productId,
            ...(quantity === undefined ? {} : { quantity }),
            ...extra,
          }),
        patch: (itemId: string, quantity: number) =>
          send("patch", `/items/${itemId}`, { quantity }),
        remove: (itemId: string) => send("delete", `/items/${itemId}`),
        read: async () => (await getCart(pair)).cart,
      };
    };
    const lineOf = (cart: Cart, productId: string) =>
      cart.items.find((i) => i.product.id === productId)!;

    beforeEach(async () => {
      await prisma.product.update({
        where: { id: products.plenty },
        data: { stock: 10, priceCents: 1299, isActive: true },
      });
      await prisma.product.update({
        where: { id: products.few },
        data: { stock: 2, priceCents: 1299 },
      });
    });

    it("POST adds a book (default 1), raises the quantity when added again, caps it by stock", async () => {
      const g = await guest();
      const first = cartSchema.parse((await g.add(products.plenty).expect(200)).body);
      expect(lineOf(first, products.plenty).quantity).toBe(1);
      const again = cartSchema.parse((await g.add(products.plenty, 3).expect(200)).body);
      expect(again.items).toHaveLength(1);
      expect(lineOf(again, products.plenty).quantity).toBe(4);
      const capped = cartSchema.parse((await g.add(products.plenty, 99).expect(200)).body);
      expect(lineOf(capped, products.plenty).quantity).toBe(10); // stock
      expect(capped.subtotalCents).toBe(10 * 1299);
    });

    it("POST gives a cookieless guest a cart and a cookie in the same response", async () => {
      const res = await api()
        .post("/api/v1/cart/items")
        .send({ productId: products.plenty, quantity: 2 })
        .expect(200);
      const cart = cartSchema.parse(res.body);
      createdCarts.push(cart.id);
      expect(cart.itemCount).toBe(2);
      expect(String(res.headers["set-cookie"])).toMatch(/^sw_cart=/);
    });

    it("POST for a book it can't sell creates no cart for a cookieless guest", async () => {
      // Not a count of all guest carts: other test files create some at the same time.
      const resolve = vi.spyOn(app.get(CartService), "resolve");
      try {
        const unknown = await api()
          .post("/api/v1/cart/items")
          .send({ productId: randomUUID() })
          .expect(404);
        const gone = await api()
          .post("/api/v1/cart/items")
          .send({ productId: products.gone })
          .expect(404);
        expect(resolve).not.toHaveBeenCalled(); // no cart looked up or created
        expect(unknown.headers["set-cookie"]).toBeUndefined();
        expect(gone.headers["set-cookie"]).toBeUndefined();
      } finally {
        resolve.mockRestore();
      }
    });

    it("POST ignores a price sent by the client and refuses books it can't sell", async () => {
      const g = await guest();
      const cart = cartSchema.parse(
        (await g.add(products.plenty, 1, { priceCents: 1, unitPriceCents: 1 }).expect(200)).body,
      );
      expect(lineOf(cart, products.plenty).unitPriceCents).toBe(1299);
      await g.add(randomUUID()).expect(404);
      await g.add("not-a-uuid").expect(404); // ids are opaque strings in the contract
      await g.add(products.gone).expect(404); // deactivated
      await prisma.product.update({ where: { id: products.few }, data: { stock: 0 } });
      const soldOut = await g.add(products.few).expect(409);
      expect((soldOut.body as ApiErrorBody).message).toBe("This book is sold out.");
      await g.add(products.plenty, 0).expect(400);
      await g.add(products.plenty, 100).expect(400); // over MAX_CART_LINE_QUANTITY
    });

    it("PATCH sets the quantity, and explains a quantity above the stock on the field", async () => {
      const g = await guest();
      const added = cartSchema.parse((await g.add(products.few, 1).expect(200)).body);
      const itemId = lineOf(added, products.few).id;
      const patched = cartSchema.parse((await g.patch(itemId, 2).expect(200)).body);
      expect(lineOf(patched, products.few).quantity).toBe(2);
      // A price slipped into the body changes nothing: the line is priced from the book.
      const smuggled = cartSchema.parse(
        (
          await api()
            .patch(`/api/v1/cart/items/${itemId}`)
            .set("Cookie", g.pair)
            .send({ quantity: 2, unitPriceCents: 1, lineTotalCents: 2, subtotalCents: 2 })
            .expect(200)
        ).body,
      );
      expect(lineOf(smuggled, products.few)).toMatchObject({
        unitPriceCents: 1299,
        lineTotalCents: 2 * 1299,
      });
      expect(smuggled.subtotalCents).toBe(2 * 1299);
      const tooMany = await g.patch(itemId, 3).expect(409);
      expect((tooMany.body as ApiErrorBody).details).toEqual({
        fieldErrors: { quantity: ["Only 2 left in stock."] },
      });
      expect(lineOf(await g.read(), products.few).quantity).toBe(2); // unchanged
      await g.patch(itemId, 0).expect(400);
      await g.patch(randomUUID(), 1).expect(404);
      await g.patch("nope", 1).expect(404);
    });

    it("★ gift options: set when adding, kept when added again without, changed or dropped by PATCH", async () => {
      const g = await guest();
      const wrapped = cartSchema.parse(
        (
          await g
            .add(products.plenty, 1, { gift: { message: "  Happy birthday!\nLove, Ada  " } })
            .expect(200)
        ).body,
      );
      const line = lineOf(wrapped, products.plenty);
      expect(line.gift).toEqual({ message: "Happy birthday!\nLove, Ada" }); // trimmed
      expect(wrapped.subtotalCents).toBe(1299); // wrapping is free
      // Added again from a card's quick-add (no gift field): the options stay.
      const again = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
      expect(lineOf(again, products.plenty)).toMatchObject({ quantity: 2, gift: line.gift });
      // A blank message is wrapped, no card.
      const blank = cartSchema.parse(
        (
          await api()
            .patch(`/api/v1/cart/items/${line.id}`)
            .set("Cookie", g.pair)
            .send({ gift: { message: "   " } })
            .expect(200)
        ).body,
      );
      expect(lineOf(blank, products.plenty)).toMatchObject({
        quantity: 2,
        gift: { message: null },
      });
      const dropped = cartSchema.parse(
        (
          await api()
            .patch(`/api/v1/cart/items/${line.id}`)
            .set("Cookie", g.pair)
            .send({ gift: null })
            .expect(200)
        ).body,
      );
      expect(lineOf(dropped, products.plenty).gift).toBeNull();
      // Validation: too long, control characters, an empty PATCH.
      await g.add(products.plenty, 1, { gift: { message: "x".repeat(301) } }).expect(400);
      await g.add(products.plenty, 1, { gift: { message: "bell\u0007" } }).expect(400);
      await api().patch(`/api/v1/cart/items/${line.id}`).set("Cookie", g.pair).send({}).expect(400);
    });

    it("the database refuses a gift message without a gift or over 300 characters", async () => {
      const g = await guest();
      const cart = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
      const id = lineOf(cart, products.plenty).id;
      await expect(
        prisma.cartItem.update({ where: { id }, data: { giftMessage: "hi" } }),
      ).rejects.toThrow(/cart_items_gift_message_check/);
      await expect(
        prisma.cartItem.update({
          where: { id },
          data: { isGift: true, giftMessage: "x".repeat(301) },
        }),
      ).rejects.toThrow(/cart_items_gift_message_check/);
    });

    it("DELETE removes a line; deleting it again is a 404", async () => {
      const g = await guest();
      await g.add(products.plenty, 2).expect(200);
      const cart = cartSchema.parse((await g.add(products.few, 1).expect(200)).body);
      const after = cartSchema.parse(
        (await g.remove(lineOf(cart, products.plenty).id).expect(200)).body,
      );
      expect(after.items.map((i) => i.product.id)).toEqual([products.few]);
      await g.remove(lineOf(cart, products.plenty).id).expect(404);
    });

    it("never touches another cart's line, whatever the id", async () => {
      const alice = await guest();
      const bob = await guest();
      const cart = cartSchema.parse((await alice.add(products.plenty, 2).expect(200)).body);
      const aliceItem = lineOf(cart, products.plenty).id;
      await bob.patch(aliceItem, 5).expect(404);
      await bob.remove(aliceItem).expect(404);
      expect(lineOf(await alice.read(), products.plenty).quantity).toBe(2);
    });

    it("warns about a changed price until the line is changed", async () => {
      const g = await guest();
      const cart = cartSchema.parse((await g.add(products.plenty, 1).expect(200)).body);
      await prisma.product.update({ where: { id: products.plenty }, data: { priceCents: 1399 } });
      const line = lineOf(await g.read(), products.plenty);
      expect(line).toMatchObject({
        unitPriceCents: 1399,
        notice: "PRICE_CHANGED",
        previousUnitPriceCents: 1299,
      });
      const patched = cartSchema.parse(
        (await g.patch(lineOf(cart, products.plenty).id, 2).expect(200)).body,
      );
      expect(lineOf(patched, products.plenty)).toMatchObject({
        notice: null,
        previousUnitPriceCents: null,
        lineTotalCents: 2 * 1399,
      });
    });

    it("keeps the 'quantity reduced' warning across reads until the line is changed", async () => {
      const g = await guest();
      const cart = cartSchema.parse((await g.add(products.plenty, 6).expect(200)).body);
      await prisma.product.update({ where: { id: products.plenty }, data: { stock: 4 } });
      for (let read = 0; read < 2; read++) {
        expect(lineOf(await g.read(), products.plenty)).toMatchObject({
          quantity: 4,
          notice: "QUANTITY_REDUCED",
        });
      }
      const patched = cartSchema.parse(
        (await g.patch(lineOf(cart, products.plenty).id, 3).expect(200)).body,
      );
      expect(lineOf(patched, products.plenty).notice).toBeNull();
    });

    it("counts every add when two tabs add the same book at the same moment", async () => {
      const g = await guest();
      await Promise.all(Array.from({ length: 5 }, () => g.add(products.plenty, 1).expect(200)));
      expect(lineOf(await g.read(), products.plenty).quantity).toBe(5);
    });

    it("bumps the cart's last use on every change", async () => {
      const g = await guest();
      const cart = await g.read();
      await prisma.cart.update({
        where: { id: cart.id },
        data: { updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) },
        select: { id: true },
      });
      await g.add(products.plenty, 1).expect(200);
      const { updatedAt } = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
      expect(Date.now() - updatedAt.getTime()).toBeLessThan(60_000);
    });
  });

  describe("after payment: only the purchased items leave the cart", () => {
    const orderIds: string[] = [];
    afterAll(async () => {
      if (prisma) await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    });

    /** A PENDING order placed from `cartId` for these books, as Phase 14's checkout will. */
    const orderFrom = async (cartId: string, lines: [string, number][], userIdOf?: string) => {
      const order = await prisma.order.create({
        data: {
          number: testOrderNumber(randomUUID()),
          email: `cart-${tag}@example.test`,
          userId: userIdOf ?? null,
          subtotalCents: 0,
          shippingCents: 0,
          vatCents: 0,
          totalCents: 0,
          shippingAddress: {},
          cartId,
          items: {
            create: lines.map(([productId, quantity]) => ({
              productId,
              quantity,
              title: "T",
              authorNames: "A",
              format: "PAPERBACK" as const,
              isbn: "9780000000000",
              unitPriceCents: 1299,
              vatRateBps: 700,
            })),
          },
        },
        select: { id: true },
      });
      orderIds.push(order.id);
      return order.id;
    };
    const quantities = async (cartId: string) =>
      Object.fromEntries(
        (
          await prisma.cartItem.findMany({
            where: { cartId },
            select: { productId: true, quantity: true },
          })
        ).map((l) => [l.productId, l.quantity]),
      );
    const cartWith = async (lines: [string, number][]) => {
      const { cart } = await getCart();
      await prisma.cartItem.createMany({
        data: lines.map(([productId, quantity]) => ({ cartId: cart.id, productId, quantity })),
      });
      return cart.id;
    };

    it("takes out the bought books and keeps what another tab added while paying", async () => {
      const { plenty, few, gone } = products;
      const cartId = await cartWith([
        [plenty, 2],
        [few, 1],
      ]);
      const orderId = await orderFrom(cartId, [[plenty, 2]]);
      // Meanwhile, in another tab: one more book, one more copy of another.
      await prisma.cartItem.create({ data: { cartId, productId: gone, quantity: 1 } });
      await prisma.cartItem.updateMany({
        where: { cartId, productId: few },
        data: { quantity: 2 },
      });
      expect(await app.get(CartService).removePurchased(orderId)).toEqual({
        lowered: 0,
        removed: 1,
      });
      expect(await quantities(cartId)).toEqual({ [few]: 2, [gone]: 1 });
    });

    it("keeps extra copies added on top of what was ordered", async () => {
      const cartId = await cartWith([[products.plenty, 5]]);
      const orderId = await orderFrom(cartId, [[products.plenty, 2]]);
      await app.get(CartService).removePurchased(orderId);
      expect(await quantities(cartId)).toEqual({ [products.plenty]: 3 });
    });

    it("removes once, even when the payment webhook arrives twice at the same moment", async () => {
      const cartId = await cartWith([[products.plenty, 4]]);
      const orderId = await orderFrom(cartId, [[products.plenty, 2]]);
      const carts = app.get(CartService);
      const results = await Promise.all([
        carts.removePurchased(orderId),
        carts.removePurchased(orderId),
      ]);
      expect(results.filter((r) => r !== null)).toHaveLength(1);
      expect(await carts.removePurchased(orderId)).toBeNull(); // and again, later
      expect(await quantities(cartId)).toEqual({ [products.plenty]: 2 });
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order.cartItemsRemovedAt).not.toBeNull();
    });

    it("follows a guest who signs in before the payment is confirmed", async () => {
      await prisma.cart.deleteMany({ where: { userId } });
      const { cart, pair } = await getCart();
      await prisma.cartItem.createMany({
        data: [
          { cartId: cart.id, productId: products.plenty, quantity: 2 },
          { cartId: cart.id, productId: products.few, quantity: 1 },
        ],
      });
      const orderId = await orderFrom(cart.id, [[products.plenty, 2]]);
      signedInUser = userId; // signs in: the guest cart merges into the user's and is deleted
      const merged = await getCart(pair);
      expect(merged.cart.items).toHaveLength(2);
      await app.get(CartService).removePurchased(orderId);
      expect(await quantities(merged.cart.id)).toEqual({ [products.few]: 1 });
    });

    it("does nothing, once, when the cart is gone", async () => {
      const cartId = await cartWith([[products.plenty, 1]]);
      const orderId = await orderFrom(cartId, [[products.plenty, 1]]);
      await prisma.cart.delete({ where: { id: cartId } });
      expect(await app.get(CartService).removePurchased(orderId)).toBeNull();
      const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
      expect(order).toMatchObject({ cartId: null });
      expect(order.cartItemsRemovedAt).not.toBeNull();
    });
  });
});
