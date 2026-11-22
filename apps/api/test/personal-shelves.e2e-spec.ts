import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { PersonalShelves } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Personal shelves (CHECKLIST 25.2) over HTTP against the real database: next in a
 * series, more by authors, like what you viewed, picked for you, interests, and what is
 * never shown. Fixture vectors sit on their own axes (300+), so the real catalog's
 * books stay far below the similarity floor and can't creep into the answers.
 */
describe("personal shelves (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let model: string;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);

  const parentGenreId = randomUUID();
  const genreId = randomUUID();
  const seriesId = randomUUID();
  const authorA = randomUUID();
  const authorC = randomUUID();
  const reader = randomUUID();
  const newcomer = randomUUID();
  const orderId = randomUUID();
  const work = {
    s1: randomUUID(),
    s2: randomUUID(),
    s3: randomUUID(),
    byA: randomUUID(),
    viewed: randomUUID(),
    nearViewed: randomUUID(),
    nearBought: randomUUID(),
    unrelated: randomUUID(),
  };
  const book: Record<string, string> = {};

  /** Unit vector along `axis`, tilted toward `axis + 1` by `tilt` radians. */
  const vec = (axis: number, tilt = 0) => {
    const v = Array.from({ length: 384 }, () => 0);
    v[axis] = Math.cos(tilt);
    v[axis + 1] = Math.sin(tilt);
    return v;
  };

  const addBook = async (
    key: string,
    workId: string,
    vector: number[],
    over: { language?: string; stock?: number; authorId?: string } = {},
  ) => {
    const id = randomUUID();
    book[key] = id;
    await prisma.product.create({
      data: {
        id,
        slug: `ps-${tag}-${key.toLowerCase()}`,
        isbn: testIsbn(),
        workId,
        genreId,
        title: `PS ${key}`,
        description: "Personal shelves fixture",
        publisher: "Test",
        format: "PAPERBACK",
        language: over.language ?? "en",
        pages: 100,
        publishedYear: 2000,
        priceCents: 1000,
        stock: over.stock ?? 3,
        ...(over.authorId && {
          authors: { create: { authorId: over.authorId, role: "AUTHOR", position: 0 } },
        }),
      },
    });
    await upsertEmbedding(prisma, {
      productId: id,
      vector,
      model,
      contentHash: "0".repeat(64),
    });
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    model = app.get(EmbeddingService).model;

    await prisma.genre.create({
      data: { id: parentGenreId, slug: `ps-${tag}`, name: "PS parent" },
    });
    await prisma.genre.create({
      data: { id: genreId, slug: `ps-${tag}-sub`, name: "PS genre", parentId: parentGenreId },
    });
    await prisma.series.create({ data: { id: seriesId, slug: `ps-${tag}`, name: `Saga ${tag}` } });
    await prisma.author.createMany({
      data: [
        { id: authorA, slug: `ps-${tag}-a`, name: "Author A" },
        { id: authorC, slug: `ps-${tag}-c`, name: "Author C" },
      ],
    });
    await prisma.work.createMany({
      data: [
        { id: work.s1, title: "Saga 1", seriesId, seriesPosition: 1 },
        { id: work.s2, title: "Saga 2", seriesId, seriesPosition: 2 },
        { id: work.s3, title: "Saga 3", seriesId, seriesPosition: 3 },
        ...[work.byA, work.viewed, work.nearViewed, work.nearBought, work.unrelated].map((id) => ({
          id,
          title: "Other",
        })),
      ],
    });

    await addBook("s1", work.s1, vec(300), { authorId: authorA });
    // Book 2: the English edition is sold out, the German one in stock.
    await addBook("s2en", work.s2, vec(320), { authorId: authorA, stock: 0 });
    await addBook("s2de", work.s2, vec(320), { authorId: authorA, language: "de" });
    await addBook("s3", work.s3, vec(322), { authorId: authorA });
    await addBook("byA", work.byA, vec(324), { authorId: authorA });
    await addBook("viewed", work.viewed, vec(310), { authorId: authorC });
    await addBook("nearViewed", work.nearViewed, vec(310, 0.4));
    await addBook("nearBought", work.nearBought, vec(300, 0.3));
    await addBook("unrelated", work.unrelated, vec(330));

    await prisma.user.createMany({
      data: [
        // Both consented to personalised suggestions (without it: personalization.e2e-spec.ts).
        { id: reader, email: `ps-${tag}@example.test`, name: "Reader", personalizedAt: new Date() },
        {
          id: newcomer,
          email: `ps-${tag}-new@example.test`,
          name: "Newcomer",
          personalizedAt: new Date(),
        },
      ],
    });
    await prisma.order.create({
      data: {
        id: orderId,
        number: testOrderNumber(orderId),
        userId: reader,
        email: `ps-${tag}@example.test`,
        status: "DELIVERED",
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 65,
        totalCents: 1000,
        shippingAddress: {},
        items: {
          create: {
            productId: book.s1!,
            title: "PS s1",
            authorNames: "Author A",
            format: "PAPERBACK",
            isbn: testIsbn(),
            unitPriceCents: 1000,
            quantity: 1,
            vatRateBps: 700,
          },
        },
      },
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { id: orderId } });
      await prisma.user.deleteMany({ where: { id: { in: [reader, newcomer] } } });
      await prisma.product.deleteMany({ where: { id: { in: Object.values(book) } } });
      await prisma.work.deleteMany({ where: { id: { in: Object.values(work) } } });
      await prisma.series.deleteMany({ where: { id: seriesId } });
      await prisma.author.deleteMany({ where: { id: { in: [authorA, authorC] } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
      await prisma.genre.deleteMany({ where: { id: parentGenreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = null;
  });

  const api = () => request(app.getHttpServer());
  const shelves = async (viewed: string[] = []) => {
    const res = await api()
      .get("/api/v1/personal/shelves")
      .query(viewed.length ? { viewed: viewed.join(",") } : {})
      .expect(200);
    return res.body as PersonalShelves;
  };
  /** kind → [fixture key, reason] of each book, fixture books only. */
  const summary = (body: PersonalShelves) => {
    const keyOf = new Map(Object.entries(book).map(([k, id]) => [id, k]));
    return Object.fromEntries(
      body.shelves.map((s) => [
        s.kind,
        s.books.flatMap((b) => (keyOf.has(b.book.id) ? [[keyOf.get(b.book.id), b.reason]] : [])),
      ]),
    );
  };

  it("a guest gets only the viewed shelf, and nothing without views", async () => {
    expect(await shelves()).toEqual({ shelves: [] });
    const body = await shelves([book.viewed!, "not-a-uuid"]);
    expect(body.shelves.map((s) => s.kind)).toEqual(["SIMILAR_TO_VIEWED", "RECENTLY_VIEWED"]);
    expect(summary(body)).toEqual({
      SIMILAR_TO_VIEWED: [["nearViewed", { type: "viewed", title: "PS viewed" }]],
      RECENTLY_VIEWED: [["viewed", { type: "recent" }]],
    });
  });

  it("a reader gets series, authors, viewed and picked-for-you shelves, each work once", async () => {
    signedIn = reader;
    // Signed in, the browser's list is ignored: only the account's (opt-in) counts.
    expect((await shelves([book.viewed!])).shelves.map((s) => s.kind)).not.toContain(
      "SIMILAR_TO_VIEWED",
    );
    await api()
      .patch("/api/v1/account/recently-viewed")
      .send({ remembering: true, add: [book.viewed!] })
      .expect(200);
    const body = await shelves();
    expect(body.shelves.map((s) => s.kind)).toEqual([
      "NEXT_IN_SERIES",
      "MORE_BY_AUTHORS",
      "SIMILAR_TO_VIEWED",
      "PICKED_FOR_YOU",
      "RECENTLY_VIEWED",
    ]);
    expect(summary(body)).toEqual({
      // Book 2, not 3; the in-stock German edition over the sold-out English one.
      NEXT_IN_SERIES: [["s2de", { type: "series", series: `Saga ${tag}`, position: 2 }]],
      // Book 2 is already on the series shelf; the bought book 1 never shows.
      MORE_BY_AUTHORS: expect.arrayContaining([
        ["s3", { type: "author", author: { slug: `ps-${tag}-a`, name: "Author A" } }],
        ["byA", { type: "author", author: { slug: `ps-${tag}-a`, name: "Author A" } }],
      ]) as unknown,
      SIMILAR_TO_VIEWED: [["nearViewed", { type: "viewed", title: "PS viewed" }]],
      PICKED_FOR_YOU: [["nearBought", { type: "liked", title: "PS s1" }]],
      RECENTLY_VIEWED: [["viewed", { type: "recent" }]],
    });
    const ids = body.shelves
      .filter((s) => s.kind !== "RECENTLY_VIEWED")
      .flatMap((s) => s.books.map((b) => b.book.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(book.s1);
    expect(ids).not.toContain(book.unrelated);
  });

  it("a low rating turns an author off and pushes similar books away", async () => {
    signedIn = reader;
    const review = await prisma.review.create({
      data: { userId: reader, productId: book.s1!, rating: 1, body: "Not for me." },
    });
    try {
      const body = summary(await shelves());
      expect(body.MORE_BY_AUTHORS).toBeUndefined();
      expect(body.PICKED_FOR_YOU).toBeUndefined();
      expect(body.NEXT_IN_SERIES).toHaveLength(1); // they still own book 1
    } finally {
      await prisma.review.delete({ where: { id: review.id } });
    }
  });

  it("interests: signed in only, replace the list, unknown genres are a field error", async () => {
    await api().get("/api/v1/account/interests").expect(401);

    signedIn = newcomer;
    expect((await api().get("/api/v1/account/interests").expect(200)).body).toEqual({
      genreIds: [],
    });
    const bad = await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [randomUUID()] })
      .expect(400);
    expect((bad.body as { details: { fieldErrors: Record<string, string[]> } }).details).toEqual({
      fieldErrors: { genreIds: ["Unknown genre in the list."] },
    });
    await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [genreId, genreId] })
      .expect(400);

    const saved = await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [parentGenreId] })
      .expect(200);
    expect(saved.body).toEqual({ genreIds: [parentGenreId] });
  });

  it("with only interests, picked-for-you is the chosen genre's books (sub-genres too)", async () => {
    signedIn = newcomer;
    await api()
      .patch("/api/v1/account/interests")
      .send({ genreIds: [parentGenreId] })
      .expect(200);
    const body = await shelves();
    expect(body.shelves.map((s) => s.kind)).toEqual(["PICKED_FOR_YOU"]);
    expect(body.shelves[0]!.books.every((b) => b.reason.type === "interest")).toBe(true);
    expect(body.shelves[0]!.books[0]!.reason).toEqual({ type: "interest", genre: "PS parent" });
    // One edition per work: book 2 shows once.
    const works = body.shelves[0]!.books.map((b) => b.book.workId);
    expect(new Set(works).size).toBe(works.length);

    await api().patch("/api/v1/account/interests").send({ genreIds: [] }).expect(200);
    expect(await shelves()).toEqual({ shelves: [] });
  });

  it("the database keeps series number and series together", async () => {
    // A number needs a series. (No number in a series is fine since CHECKLIST 25.5: a
    // companion book.)
    await expect(
      prisma.$executeRaw`UPDATE works SET series_id = NULL WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_position_needs_series/);
    // A box set holds numbers instead of having one; a reading place is only for volumes.
    await expect(
      prisma.$executeRaw`UPDATE works SET series_covers = '{1,2}' WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_covers_box_set/);
    await expect(
      prisma.$executeRaw`UPDATE works SET series_reading_position = 0 WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_reading_position_volume/);
    await expect(
      prisma.$executeRaw`UPDATE works SET series_position = 0 WHERE id = ${work.s3}::uuid`,
    ).rejects.toThrow(/works_series_position_positive/);
    await expect(
      prisma.work.update({ where: { id: work.s3 }, data: { seriesPosition: 2 } }),
    ).rejects.toThrow(/Unique constraint/);
  });
});
