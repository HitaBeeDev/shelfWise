import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { SIGN_IN } from "../src/modules/auth/contract-auth.guard.js";
import { BackInStockService } from "../src/modules/inventory/back-in-stock.service.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

const MAILPIT = "http://localhost:8025/api/v1";

/**
 * ★ Back-in-stock notices (CHECKLIST 15), signed-in customers only: the routes over HTTP
 * (a test middleware sets `req.user` until Phase 10), the claim against Postgres, and the
 * whole path through Redis and the worker into Mailpit.
 */
describe("back in stock (database, Redis, Mailpit)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let service: BackInStockService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const users = Array.from({ length: 4 }, () => randomUUID());
  const books: string[] = [];
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    service = app.get(BackInStockService);
    await prisma.genre.create({ data: { id: genreId, slug: `bis-${tag}`, name: "T" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    for (const [i, id] of users.entries()) {
      await prisma.user.create({
        data: { id, email: `bis-${tag}-${i}@example.test`, name: `Reader ${i}` },
      });
    }
  }, 60_000);

  afterEach(() => {
    signedInUser = null;
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.user.deleteMany({ where: { id: { in: users } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`subject:"${tag}"`)}`, {
      method: "DELETE",
    });
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const bookWith = async (stock: number, isActive = true) => {
    const id = randomUUID();
    books.push(id);
    const slug = `bis-${tag}-${books.length}`;
    await prisma.product.create({
      data: {
        id,
        slug,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `Back ${tag} ${books.length}`,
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
    return { id, slug };
  };
  const subscribers = (productId: string) =>
    prisma.backInStockSubscription.count({ where: { productId } });
  const setStock = (id: string, stock: number) =>
    prisma.product.update({ where: { id }, data: { stock }, select: { id: true } });
  const subscribeAll = async (productId: string, who = users) => {
    await prisma.backInStockSubscription.createMany({
      data: who.map((userId) => ({ userId, productId })),
    });
  };

  it("needs a signed-in customer", async () => {
    const { slug } = await bookWith(0);
    const res = await api().post(`/api/v1/books/${slug}/notify-me`).expect(401);
    // The route needs a user (contract): ContractAuthGuard answers before the service.
    expect((res.body as { message: string }).message).toBe(SIGN_IN);
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(401);
    await api().get(`/api/v1/books/${slug}/notify-me`).expect(401);
  });

  it("subscribes to a sold-out book once, however often asked, and cancels", async () => {
    const { id, slug } = await bookWith(0);
    signedInUser = users[0]!;
    const status = async () =>
      (await api().get(`/api/v1/books/${slug}/notify-me`).expect(200)).body as unknown;
    expect(await status()).toEqual({ subscribed: false });
    await api().post(`/api/v1/books/${slug}/notify-me`).expect(204);
    await api().post(`/api/v1/books/${slug}/notify-me`).expect(204);
    expect(await subscribers(id)).toBe(1);
    expect(await status()).toEqual({ subscribed: true });
    // Only the asker's own request counts.
    signedInUser = users[1]!;
    expect(await status()).toEqual({ subscribed: false });
    signedInUser = users[0]!;
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(204);
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(204);
    expect(await subscribers(id)).toBe(0);
    expect(await status()).toEqual({ subscribed: false });
  });

  it("refuses a book that is in stock (409) or doesn't exist / was withdrawn (404)", async () => {
    signedInUser = users[0]!;
    const inStock = await bookWith(3);
    const res = await api().post(`/api/v1/books/${inStock.slug}/notify-me`).expect(409);
    expect((res.body as { message: string }).message).toBe(
      "This book is in stock: you can order it now.",
    );
    const outOfPrint = await bookWith(0);
    await prisma.product.update({ where: { id: outOfPrint.id }, data: { outOfPrint: true } });
    const oop = await api().post(`/api/v1/books/${outOfPrint.slug}/notify-me`).expect(409);
    expect((oop.body as { message: string }).message).toBe(
      "This edition is out of print: it won't be back.",
    );
    expect(await subscribers(outOfPrint.id)).toBe(0);
    const withdrawn = await bookWith(0, false);
    await api().post(`/api/v1/books/${withdrawn.slug}/notify-me`).expect(404);
    await api().post(`/api/v1/books/no-such-book-${tag}/notify-me`).expect(404);
  });

  it("★ notifies everyone once when the book is back, and nobody while it's sold out", async () => {
    const { id } = await bookWith(0);
    await subscribeAll(id);
    expect(await service.notify([id])).toBe(0); // still sold out
    expect(await subscribers(id)).toBe(users.length);

    await setStock(id, 2);
    expect(await service.notify([id])).toBe(users.length);
    expect(await subscribers(id)).toBe(0); // one-off: the subscriptions end
    expect(await service.notify([id])).toBe(0);
  });

  it("★ splits the list between concurrent checks instead of doubling it", async () => {
    const { id } = await bookWith(5);
    await subscribeAll(id);
    const counts = await Promise.all(Array.from({ length: 6 }, () => service.notify([id])));
    expect(counts.reduce((a, b) => a + b, 0)).toBe(users.length);
  });

  it("keeps the subscriptions when the emails can't be queued", async () => {
    const { id } = await bookWith(1);
    await subscribeAll(id);
    const spy = vi
      .spyOn(app.get(EmailQueue), "enqueueBackInStock")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(service.notify([id])).rejects.toThrow("Redis unreachable");
    expect(await subscribers(id)).toBe(users.length);
    spy.mockRestore();
  });

  it("sold out again before sending: no email, and the customer keeps their place", async () => {
    const { id } = await bookWith(0);
    const message = await service.noticeEmail({
      userId: users[1]!,
      productId: id,
      subscriptionId: randomUUID(),
    });
    expect(message).toBeNull();
    expect(
      await prisma.backInStockSubscription.count({ where: { productId: id, userId: users[1]! } }),
    ).toBe(1);
  });

  it("the hourly sweep catches a restock whose check was never queued", async () => {
    const { id } = await bookWith(4); // restocked "silently"
    await subscribeAll(id, [users[2]!]);
    expect(await service.sweep()).toBeGreaterThanOrEqual(1);
    expect(await subscribers(id)).toBe(0);
  });

  it("★ all the way: a restock check reaches the customer's inbox", async () => {
    app.get(InventoryJobs).start();
    app.get(EmailJobs).start();
    const { id, slug } = await bookWith(0);
    const reader = users[3]!;
    await subscribeAll(id, [reader]);
    await setStock(id, 6);
    await app.get(InventoryQueue).enqueueStockCheck([id]);

    // Earlier tests queued notices to the same readers: look for this book's own email.
    const title = `Back ${tag} ${books.length}`;
    const to = `bis-${tag}-3@example.test`;
    const query = encodeURIComponent(`to:"${to}" subject:"${title}"`);
    let mail: { Subject: string; HTML: string } | null = null;
    for (let i = 0; i < 60 && !mail; i++) {
      const res = await fetch(`${MAILPIT}/search?query=${query}`);
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages[0]) {
        mail = (await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as {
          Subject: string;
          HTML: string;
        };
      } else await new Promise((r) => setTimeout(r, 250));
    }
    expect(mail?.Subject).toBe(`Back in stock: ${title}`);
    expect(mail!.HTML).toContain(`http://localhost:3000/book/${slug}`);
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`, {
      method: "DELETE",
    });
  });
});
