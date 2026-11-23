import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cartSchema, wishlistsSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { CartService } from "../src/modules/cart/cart.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ "Save for later" and "move to wishlist" from the cart (CHECKLIST 25.7): saved lines
 * stay on the cart but out of it (not counted, not checked out, not taken out after a
 * payment), work for guests and merge on sign-in; moving to the wishlist is signed-in.
 */
describe("cart: save for later, move to wishlist (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workIds = [randomUUID(), randomUUID(), randomUUID()];
  const userId = randomUUID();
  const email = `saved-${tag}@example.test`;
  const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
  const carts: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `saved-${tag}`, name: "Saved" } });
    await prisma.work.createMany({ data: workIds.map((id) => ({ id, title: "W" })) });
    await prisma.user.create({ data: { id: userId, email, name: "Sam Saver" } });
    for (const [i, id] of [a, b, c].entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `saved-${tag}-${i}`,
          isbn: testIsbn(),
          workId: workIds[i]!,
          genreId,
          title: `Saved ${i}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2020,
          priceCents: 1000,
          stock: 5,
        },
      });
    }
  }, 60_000);

  afterEach(async () => {
    signedIn = null;
    await prisma.product.updateMany({
      where: { id: { in: [a, b, c] } },
      data: { stock: 5, priceCents: 1000 },
    });
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.cart.deleteMany({ where: { OR: [{ id: { in: carts } }, { userId }] } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.product.deleteMany({ where: { id: { in: [a, b, c] } } });
      await prisma.work.deleteMany({ where: { id: { in: workIds } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const withCookie = <T extends request.Test>(req: T, cookie?: string) =>
    cookie ? req.set("Cookie", cookie) : req;
  /** A guest cart holding these books, and its cookie. */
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
  const cart = async (cookie?: string) =>
    cartSchema.parse((await withCookie(api().get("/api/v1/cart"), cookie).expect(200)).body);
  const lineId = async (productId: string, cookie?: string) => {
    const c = await cart(cookie);
    return [...c.items, ...c.saved].find((i) => i.product.id === productId)!.id;
  };
  /** PATCH the line of this book (in the cart or saved), expecting `status`. */
  const patch = async (status: number, productId: string, body: object, cookie?: string) =>
    withCookie(api().patch(`/api/v1/cart/items/${await lineId(productId, cookie)}`), cookie)
      .send(body)
      .expect(status);

  it("★ a saved book leaves the cart's count and total, keeps its gift, and comes back", async () => {
    const cookie = await guestWith([
      [a, 2],
      [b, 1],
    ]);
    await patch(200, a, { gift: { message: "For you" } }, cookie);
    const saved = cartSchema.parse((await patch(200, a, { savedForLater: true }, cookie)).body);
    expect(saved).toMatchObject({ itemCount: 1, subtotalCents: 1000 });
    expect(saved.items.map((i) => i.product.id)).toEqual([b]);
    expect(saved.saved).toHaveLength(1);
    expect(saved.saved[0]!.product.id).toBe(a);
    expect(saved.saved[0]).toMatchObject({
      quantity: 2,
      available: true,
      previousUnitPriceCents: null,
      gift: { message: "For you" },
    });

    // The quantity of a saved line isn't changed in place.
    await patch(400, a, { quantity: 3 }, cookie);

    // A price change while it waits is reported; back in the cart at today's price.
    await prisma.product.update({ where: { id: a }, data: { priceCents: 1200, stock: 1 } });
    expect((await cart(cookie)).saved[0]).toMatchObject({
      unitPriceCents: 1200,
      previousUnitPriceCents: 1000,
      quantity: 1,
    });
    const back = cartSchema.parse((await patch(200, a, { savedForLater: false }, cookie)).body);
    expect(back.saved).toEqual([]);
    expect(back.items.find((i) => i.product.id === a)).toMatchObject({
      quantity: 1,
      notice: null,
      gift: { message: "For you" },
    });
  });

  it("sold out stays saved; adding a saved book again moves it back with the quantity asked", async () => {
    const cookie = await guestWith([[a, 3]]);
    await patch(200, a, { savedForLater: true }, cookie);
    await prisma.product.update({ where: { id: a }, data: { stock: 0 } });
    expect((await cart(cookie)).saved[0]).toMatchObject({ available: false });
    await patch(409, a, { savedForLater: false }, cookie);
    await prisma.product.update({ where: { id: a }, data: { stock: 5 } });

    const added = cartSchema.parse(
      (
        await api()
          .post("/api/v1/cart/items")
          .set("Cookie", cookie)
          .send({ productId: a, quantity: 1 })
          .expect(200)
      ).body,
    );
    expect(added).toMatchObject({ itemCount: 1, saved: [] });
  });

  it("★ merge on sign-in: guest's saved books join, a guest cart line takes back a saved one", async () => {
    // The user saved b earlier.
    signedIn = userId;
    await api().post("/api/v1/cart/items").send({ productId: b, quantity: 1 }).expect(200);
    await patch(200, b, { savedForLater: true });
    signedIn = null;

    const cookie = await guestWith([
      [a, 1],
      [b, 2],
    ]);
    await patch(200, a, { savedForLater: true }, cookie);
    signedIn = userId;
    const merged = await cart(cookie);
    expect(merged.items.map((i) => [i.product.id, i.quantity])).toEqual([[b, 2]]);
    expect(merged.saved.map((i) => i.product.id)).toEqual([a]);
    await prisma.cart.deleteMany({ where: { userId } });
  });

  it("★ move to wishlist: signed-in only; works from the cart and from saved", async () => {
    const guest = await guestWith([[a, 1]]);
    await api()
      .post(`/api/v1/cart/items/${await lineId(a, guest)}/move-to-wishlist`)
      .set("Cookie", guest)
      .expect(401);

    signedIn = userId;
    await api().post("/api/v1/cart/items").send({ productId: a, quantity: 1 }).expect(200);
    await api().post("/api/v1/cart/items").send({ productId: c, quantity: 1 }).expect(200);
    await patch(200, c, { savedForLater: true });
    let after = cartSchema.parse(
      (
        await api()
          .post(`/api/v1/cart/items/${await lineId(a)}/move-to-wishlist`)
          .expect(200)
      ).body,
    );
    expect(after.items).toEqual([]);
    after = cartSchema.parse(
      (
        await api()
          .post(`/api/v1/cart/items/${await lineId(c)}/move-to-wishlist`)
          .expect(200)
      ).body,
    );
    expect(after.saved).toEqual([]);
    await api().post(`/api/v1/cart/items/${randomUUID()}/move-to-wishlist`).expect(404);
    const { lists } = wishlistsSchema.parse(
      (await api().get("/api/v1/account/wishlists").expect(200)).body,
    );
    expect(lists[0]!.items.map((i) => i.productId).sort()).toEqual([a, c].sort());
    await prisma.wishlist.deleteMany({ where: { userId } });
    await prisma.cart.deleteMany({ where: { userId } });
  });

  it("saved books aren't checked out, and a payment doesn't take them out", async () => {
    const cookie = await guestWith([
      [a, 1],
      [b, 1],
    ]);
    await patch(200, a, { savedForLater: true }, cookie);
    await patch(200, b, { savedForLater: true }, cookie);
    const input = {
      email,
      shippingAddress: {
        fullName: "Erika Mustermann",
        line1: "Musterstraße 1",
        postalCode: "10115",
        city: "Berlin",
        country: "DE",
      },
      shippingMethod: "STANDARD",
    };
    await api().post("/api/v1/checkout").set("Cookie", cookie).send(input).expect(400);

    // An order for b paid from this cart: the saved b stays.
    const cartId = (await cart(cookie)).id;
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        email,
        cartId,
        status: "PAID",
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: input.shippingAddress,
        items: {
          create: {
            productId: b,
            quantity: 1,
            unitPriceCents: 1000,
            title: "T",
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000000",
            vatRateBps: 700,
          },
        },
      },
    });
    expect(await app.get(CartService).removePurchased(id)).toEqual({ lowered: 0, removed: 0 });
    expect((await cart(cookie)).saved).toHaveLength(2);
  });
});
