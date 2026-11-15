import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { authResponseSchema, cartSchema, COOKIES } from "@shelfwise/shared";
import request, { type Response } from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";

/** A random ISBN-13 with a correct check digit. */
function validIsbn(): string {
  const body = `978${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
  const sum = [...body].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + String((10 - (sum % 10)) % 10);
}

/**
 * ★ Guest cart → sign in → merge, end to end against the real API (CHECKLIST 18): carts
 * filled through the cart API with the guest cookie, users signed in through the real
 * auth API (register / login), and the cart read the way the website does after a
 * sign-in (AuthProvider refetches the cart: the access token *and* the guest cookie, which
 * the browser still sends to /api/v1). No `req.user` is faked anywhere.
 */
describe("guest cart → login → merge (real auth)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = (n: string) => `merge-${n}-${tag}@example.com`;
  const password = "correct horse battery staple";
  const genreId = randomUUID();
  const workId = randomUUID();
  const books = { plenty: randomUUID(), few: randomUUID(), other: randomUUID() };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    vi.spyOn(app.get(EmailQueue), "enqueueAccountEmail").mockResolvedValue();
    await prisma.genre.create({ data: { id: genreId, slug: `merge-${tag}`, name: "Merge" } });
    await prisma.work.create({ data: { id: workId, title: `Merge ${tag}` } });
    for (const [key, id] of Object.entries(books)) {
      await prisma.product.create({
        data: {
          id,
          slug: `merge-${tag}-${key}`,
          isbn: validIsbn(),
          workId,
          genreId,
          title: `Merge ${key} ${tag}`,
          authorNames: "Test Author",
          description: "A test book.",
          publisher: "Test",
          format: key === "few" ? "HARDCOVER" : "PAPERBACK",
          language: key === "other" ? "en" : "de",
          pages: 200,
          publishedYear: 2020,
          priceCents: 1299,
          stock: key === "few" ? 2 : 10,
        },
      });
    }
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.cart.deleteMany({
        where: { items: { some: { productId: { in: Object.values(books) } } } },
      });
      await prisma.user.deleteMany({ where: { email: { endsWith: `-${tag}@example.com` } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(books) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  /** A browser's cookie jar for the API's host: what it set, sent back where it applies. */
  class Device {
    private cart?: string;
    accessToken?: string;

    private remember(res: Response) {
      for (const line of [res.headers["set-cookie"] ?? []].flat<(string | string[])[]>()) {
        const [pair] = line.split(";");
        const [name, value] = pair!.split("=");
        if (name !== COOKIES.guestCart) continue;
        this.cart = value ? pair : undefined; // an empty value is the API clearing it
      }
      return res;
    }

    get guestCookie() {
      return this.cart;
    }

    private send(req: request.Test) {
      if (this.cart) req.set("Cookie", this.cart);
      if (this.accessToken) req.set("Authorization", `Bearer ${this.accessToken}`);
      return req;
    }

    async cartLines(): Promise<Record<string, number>> {
      const res = this.remember(await this.send(api().get("/api/v1/cart")).expect(200));
      const cart = cartSchema.parse(res.body);
      return Object.fromEntries(cart.items.map((i) => [i.product.id, i.quantity]));
    }

    async add(productId: string, quantity: number) {
      this.remember(
        await this.send(api().post("/api/v1/cart/items")).send({ productId, quantity }).expect(200),
      );
    }

    async register(name: string) {
      const res = await api()
        .post("/api/v1/auth/register")
        .send({ email: email(name), password, name: "Merge Tester" })
        .expect(201);
      this.accessToken = authResponseSchema.parse(res.body).accessToken;
    }

    async login(name: string) {
      const res = await api()
        .post("/api/v1/auth/login")
        .send({ email: email(name), password })
        .expect(200);
      this.accessToken = authResponseSchema.parse(res.body).accessToken;
    }
  }

  it("★ a guest's books join the account's cart on login: summed, capped by stock, everywhere", async () => {
    const { plenty, few, other } = books;
    // Device B: the account already has books in its cart.
    const laptop = new Device();
    await laptop.register("sum");
    await laptop.add(plenty, 3);
    await laptop.add(few, 1);

    // Device A: shopping as a guest, then signing in.
    const phone = new Device();
    await phone.add(plenty, 4); // 3 + 4 = 7 (stock 10)
    await phone.add(few, 2); // 1 + 2 = 3 → capped at the stock, 2
    await phone.add(other, 1); // only the guest had it
    expect(phone.guestCookie).toBeDefined();
    await phone.login("sum");

    // What the website does after a sign-in: read the cart again.
    expect(await phone.cartLines()).toEqual({ [plenty]: 7, [few]: 2, [other]: 1 });
    expect(phone.guestCookie).toBeUndefined(); // the API cleared it
    // The same account on the other device sees the merged cart.
    expect(await laptop.cartLines()).toEqual({ [plenty]: 7, [few]: 2, [other]: 1 });
    // The guest cart is gone.
    expect(
      await prisma.cart.count({ where: { userId: null, items: { some: { productId: other } } } }),
    ).toBe(0);
  });

  it("★ a guest who creates an account keeps their cart", async () => {
    const browser = new Device();
    await browser.add(books.plenty, 2);
    await browser.register("new");
    expect(await browser.cartLines()).toEqual({ [books.plenty]: 2 });
    expect(browser.guestCookie).toBeUndefined();
  });

  it("merges once: signing out keeps the account's cart, and the old guest cookie adds nothing", async () => {
    const browser = new Device();
    await browser.add(books.other, 1);
    const staleCookie = browser.guestCookie!;
    await browser.register("once");
    expect(await browser.cartLines()).toEqual({ [books.other]: 1 });

    // A copy of the old cookie (another tab, a restored session) meets the account again.
    const otherTab = new Device();
    await otherTab.login("once");
    const res = await api()
      .get("/api/v1/cart")
      .set("Cookie", staleCookie)
      .set("Authorization", `Bearer ${otherTab.accessToken}`)
      .expect(200);
    expect(cartSchema.parse(res.body).items.map((i) => [i.product.id, i.quantity])).toEqual([
      [books.other, 1],
    ]);

    // Signed out (no token), the browser is a guest again with an empty cart.
    browser.accessToken = undefined;
    expect(await browser.cartLines()).toEqual({});
  });

  it("checkout right after login uses the merged cart (the merge doesn't wait for a cart page)", async () => {
    const browser = new Device();
    await browser.add(books.plenty, 1);
    await browser.register("checkout");
    // No cart request in between: straight to checkout with both credentials.
    const res = await api()
      .post("/api/v1/checkout")
      .set("Cookie", browser.guestCookie!)
      .set("Authorization", `Bearer ${browser.accessToken}`)
      .send({
        email: email("checkout"),
        shippingMethod: "STANDARD",
        shippingAddress: {
          fullName: "Erika Mustermann",
          line1: "Musterstraße 1",
          postalCode: "10115",
          city: "Berlin",
          country: "DE",
        },
      });
    // Stripe isn't configured in tests (503) or answers (201): either way, not "empty cart".
    expect([201, 502, 503]).toContain(res.status);
    expect(JSON.stringify(res.body)).not.toMatch(/cart is empty/i);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: email("checkout") } });
    const cart = await prisma.cart.findUniqueOrThrow({
      where: { userId: user.id },
      include: { items: true },
    });
    expect(cart.items.map((i) => [i.productId, i.quantity])).toEqual([[books.plenty, 1]]);
  });
});
