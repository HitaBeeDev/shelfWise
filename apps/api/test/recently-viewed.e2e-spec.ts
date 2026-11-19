import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { RECENTLY_VIEWED_MAX, type RecentlyViewedState } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Recently viewed per account (CHECKLIST 25.2): opt-in, newest first, capped, merged
 * from the browser, deleted when switched off, and private to each reader.
 */
describe("recently viewed (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const reader = randomUUID();
  const other = randomUUID();
  const books = Array.from({ length: RECENTLY_VIEWED_MAX + 2 }, () => randomUUID());

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `rv-${tag}`, name: "RV" } });
    await prisma.work.create({ data: { id: workId, title: "RV" } });
    for (const [i, id] of books.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `rv-${tag}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `RV ${i}`,
          description: "Recently viewed fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 1,
        },
      });
    }
    await prisma.user.createMany({
      data: [
        { id: reader, email: `rv-${tag}@example.test`, name: "R" },
        { id: other, email: `rv-${tag}-o@example.test`, name: "O" },
      ],
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.user.deleteMany({ where: { id: { in: [reader, other] } } });
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });

  const api = () => request(app.getHttpServer());
  const state = async () =>
    (await api().get("/api/v1/account/recently-viewed").expect(200)).body as RecentlyViewedState;
  const update = async (body: object) =>
    (await api().patch("/api/v1/account/recently-viewed").send(body).expect(200))
      .body as RecentlyViewedState;

  it("signed-in only", async () => {
    signedIn = null;
    await api().get("/api/v1/account/recently-viewed").expect(401);
    await api()
      .patch("/api/v1/account/recently-viewed")
      .send({ add: [books[0]] })
      .expect(401);
    await api().delete("/api/v1/account/recently-viewed").expect(401);
  });

  it("keeps nothing while switched off", async () => {
    expect(await state()).toEqual({ remembering: false, productIds: [] });
    expect(await update({ add: [books[0]] })).toEqual({ remembering: false, productIds: [] });
    expect(await prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(0);
  });

  it("switching on merges the browser's list (newest first, junk skipped)", async () => {
    expect(
      await update({ remembering: true, add: [books[1], "not-an-id", randomUUID(), books[0]] }),
    ).toEqual({ remembering: true, productIds: [books[1], books[0]] });
  });

  it("opening a book again moves it to the front; only the newest are kept", async () => {
    await update({ add: [books[0]] });
    expect((await state()).productIds.slice(0, 2)).toEqual([books[0], books[1]]);

    for (const id of books.slice(2)) await update({ add: [id] });
    const { productIds } = await state();
    expect(productIds).toHaveLength(RECENTLY_VIEWED_MAX);
    expect(productIds[0]).toBe(books.at(-1));
    expect(productIds).not.toContain(books[1]); // the oldest fell off
    expect(await prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(
      RECENTLY_VIEWED_MAX,
    );
  });

  it("each reader's list is their own", async () => {
    signedIn = other;
    expect(await state()).toEqual({ remembering: false, productIds: [] });
  });

  it("clear forgets the books but keeps the switch; off deletes everything", async () => {
    await api().delete("/api/v1/account/recently-viewed").expect(204);
    expect(await state()).toEqual({ remembering: true, productIds: [] });

    await update({ add: [books[2]] });
    expect(await update({ remembering: false })).toEqual({ remembering: false, productIds: [] });
    expect(await prisma.recentlyViewed.count({ where: { userId: reader } })).toBe(0);
  });
});
