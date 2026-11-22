import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { bookDetailSchema, seriesDetailSchema, seriesOwnedSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import type { OrderStatus } from "../src/generated/prisma/client.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Series pages and "you own volumes 1–3" (CHECKLIST 25.5) on Postgres rows: a series
 * with volumes 1, 2 (withdrawn), 3 and 5, a reading order, a box set of 1–3 and a
 * companion book.
 */
describe("GET /series/:slug (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const slug = `series-${tag}`;
  const seriesId = randomUUID();
  const genreId = randomUUID();
  const userId = randomUUID();
  const email = `series-${tag}@example.test`;
  // key → [position, reading, covers, active]
  const works = {
    one: [1, 3, [], true],
    two: [2, 4, [], false],
    three: [3, 5, [], true],
    five: [5, 1, [], true],
    box: [null, null, [1, 2, 3], true],
    guide: [null, null, [], true],
  } as const;
  type Key = keyof typeof works;
  const workIds = Object.fromEntries(Object.keys(works).map((k) => [k, randomUUID()])) as Record<
    Key,
    string
  >;
  const bookIds = Object.fromEntries(Object.keys(works).map((k) => [k, randomUUID()])) as Record<
    Key,
    string
  >;
  let signedInUser: string | null = null;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedInUser ? { id: signedInUser, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug, name: "T" } });
    await prisma.series.create({ data: { id: seriesId, slug, name: `Series ${tag}` } });
    await prisma.user.create({ data: { id: userId, email, name: "Reader" } });
    for (const [key, [position, reading, covers, isActive]] of Object.entries(works)) {
      const k = key as Key;
      await prisma.work.create({
        data: {
          id: workIds[k],
          title: `Work ${key}`,
          seriesId,
          seriesPosition: position,
          seriesReadingPosition: reading,
          seriesCovers: [...covers],
        },
      });
      await prisma.product.create({
        data: {
          id: bookIds[k],
          slug: `${slug}-${key}`,
          isbn: testIsbn(),
          workId: workIds[k],
          genreId,
          title: `Book ${key}`,
          authorNames: "A",
          description: "Series test fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "de",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 2,
          isActive,
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(bookIds) } } });
      await prisma.work.deleteMany({ where: { id: { in: Object.values(workIds) } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  afterEach(() => {
    signedInUser = null;
  });

  const api = () => request(app.getHttpServer());
  const order = async (status: OrderStatus, key: Key) => {
    const id = randomUUID();
    await prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId,
        email,
        status,
        ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" }),
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: { fullName: "R", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
        items: {
          create: {
            productId: bookIds[key],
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
  };

  it("★ shows the carried volumes by number, the missing ones, box sets and companions", async () => {
    const page = seriesDetailSchema.parse(
      (await api().get(`/api/v1/series/${slug}`).expect(200)).body,
    );
    expect(page.name).toBe(`Series ${tag}`);
    expect(page.volumes.map((v) => [v.position, v.readingPosition, v.books[0]?.id])).toEqual([
      [1, 3, bookIds.one],
      [3, 5, bookIds.three],
      [5, 1, bookIds.five],
    ]);
    // 2 is withdrawn, 4 was never in the shop.
    expect(page.missing).toEqual([2, 4]);
    expect(page.hasReadingOrder).toBe(true);
    expect(page.boxSets).toEqual([
      expect.objectContaining({ workId: workIds.box, covers: [1, 2, 3] }),
    ]);
    expect(page.companions.map((c) => c.workId)).toEqual([workIds.guide]);
  });

  it("★ puts the series line on the book page (CHECKLIST 25.5)", async () => {
    const detail = async (key: Key) =>
      bookDetailSchema.parse((await api().get(`/api/v1/books/${slug}-${key}`).expect(200)).body)
        .series;
    expect(await detail("three")).toEqual({
      slug,
      name: `Series ${tag}`,
      kind: "volume",
      position: 3,
      readingPosition: 5,
      covers: [],
      volumeCount: 3,
      previous: { position: 1, title: "Work one", slug: `${slug}-one` }, // 2 is withdrawn
      next: { position: 5, title: "Work five", slug: `${slug}-five` },
      readBefore: { position: 1, title: "Work one", slug: `${slug}-one` }, // read 3rd
      readAfter: null,
    });
    expect(await detail("box")).toMatchObject({
      kind: "boxSet",
      covers: [1, 2, 3],
      next: { position: 5 },
    });
    expect(await detail("guide")).toMatchObject({ kind: "companion", previous: null });
  });

  it("404s for an unknown series", async () => {
    await api().get(`/api/v1/series/no-such-series-${tag}`).expect(404);
  });

  it("★ says which volumes the reader owns: paid orders only, a box set as its volumes", async () => {
    await api().get(`/api/v1/series/${slug}/owned`).expect(401);
    signedInUser = userId;
    const owned = async () =>
      seriesOwnedSchema.parse((await api().get(`/api/v1/series/${slug}/owned`).expect(200)).body);
    expect(await owned()).toEqual({ positions: [], workIds: [] });

    await order("CANCELLED", "five");
    await order("AUTHORIZED", "five"); // money not taken yet
    await order("DELIVERED", "box");
    await order("PAID", "guide");
    const after = await owned();
    expect(after.positions).toEqual([1, 2, 3]);
    expect([...after.workIds].sort()).toEqual([workIds.box, workIds.guide].sort());
    await api().get(`/api/v1/series/no-such-series-${tag}/owned`).expect(404);
  });
});
