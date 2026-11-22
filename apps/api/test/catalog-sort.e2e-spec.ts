import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { bookListResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import type { OrderStatus } from "../src/generated/prisma/client.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";

/**
 * ★ Bestselling, title and author sorts (CHECKLIST 25.4) on real orders and Postgres rows.
 * Books: A "Zebra" by Berta Adler, B "Mond" by Carl von Zeller, C "Ärger" by Dora Lux,
 * D "Abc" with no author (editors only).
 */
describe("GET /books sorts (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `catalog-sort-${randomUUID()}`;
  const email = `${key}@example.test`;
  const genreId = randomUUID();
  const workId = randomUUID();
  const ids = { A: randomUUID(), B: randomUUID(), C: randomUUID(), D: randomUUID() };
  const authors = [
    { id: randomUUID(), name: "Berta Adler", book: ids.A },
    { id: randomUUID(), name: "Carl von Zeller", book: ids.B },
    { id: randomUUID(), name: "Dora Lux", book: ids.C },
  ];
  const editorId = randomUUID();
  const day = 86_400_000;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);

    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Sort test" } });
    await prisma.work.create({ data: { id: workId, title: "Sort test work" } });
    for (const [i, author] of authors.entries()) {
      await prisma.author.create({
        data: { id: author.id, slug: `${key}-${i}`, name: author.name },
      });
    }
    await prisma.author.create({
      data: { id: editorId, slug: `${key}-editor`, name: "Aaron Editor" },
    });
    const titles = { A: "Zebra", B: "Mond", C: "Ärger", D: "Abc" };
    for (const [letter, id] of Object.entries(ids) as [keyof typeof ids, string][]) {
      const author = authors.find((a) => a.book === id);
      await prisma.product.create({
        data: {
          id,
          slug: `${key}-${letter.toLowerCase()}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: titles[letter],
          description: "Private sort test fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 5,
          ratingCount: letter === "A" ? 5 : 1,
          authorNames: author?.name ?? "Aaron Editor",
          authors: {
            create: author
              ? { authorId: author.id, position: 0 }
              : { authorId: editorId, position: 0, role: "EDITOR" },
          },
        },
      });
    }

    // B: 2 + 1 sold. C: 1. A: nothing that counts (refunded, cancelled, only authorised,
    // or sold before the 90-day window), though more copies than anyone.
    const orders: [string, OrderStatus, number, number][] = [
      [ids.B, "PAID", 2, 1],
      [ids.B, "SHIPPED", 1, 10],
      [ids.C, "DELIVERED", 1, 2],
      [ids.A, "REFUNDED", 9, 1],
      [ids.A, "CANCELLED", 5, 1],
      [ids.A, "AUTHORIZED", 4, 1],
      [ids.A, "PAID", 7, 100],
    ];
    for (const [productId, status, quantity, daysAgo] of orders) {
      const id = randomUUID();
      await prisma.order.create({
        data: {
          id,
          number: testOrderNumber(id),
          email,
          status,
          ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" }),
          subtotalCents: 1000 * quantity,
          shippingCents: 0,
          vatCents: 0,
          totalCents: 1000 * quantity,
          shippingAddress: {
            fullName: "A Reader",
            line1: "Str. 1",
            postalCode: "10115",
            city: "Berlin",
          },
          createdAt: new Date(Date.now() - daysAgo * day),
          items: {
            create: {
              productId,
              quantity,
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
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.author.deleteMany({
        where: { id: { in: [...authors.map((a) => a.id), editorId] } },
      });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  const letterOf = (id: string) => Object.entries(ids).find(([, v]) => v === id)?.[0];

  it.each([
    ["bestselling", "BCAD"],
    ["title", "DCBA"],
    ["author", "ACBD"],
  ])("★ sorts %s, one page at a time without repeats", async (sort, expected) => {
    const seen: string[] = [];
    for (let page = 1; page <= 4; page++) {
      const response = await request(app.getHttpServer())
        .get("/api/v1/books")
        .query({ genre: key, sort, page, limit: 1 })
        .expect(200);
      const list = bookListResponseSchema.parse(response.body);
      expect(list.pageInfo).toEqual({ page, limit: 1, totalItems: 4, totalPages: 4 });
      seen.push(...list.items.map((b) => letterOf(b.id) ?? "?"));
    }
    expect(seen.join("")).toBe(expected);
  });

  it("keeps filters with an in-memory sort, and a page past the end is empty", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/books")
      .query({ genre: key, sort: "author", author: `${key}-1`, page: 2 })
      .expect(200);
    const list = bookListResponseSchema.parse(response.body);
    expect(list.items).toEqual([]);
    expect(list.pageInfo.totalItems).toBe(1);
  });
});
