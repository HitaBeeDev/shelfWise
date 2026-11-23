import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  bookshelfSchema,
  shelfBookSchema,
  shelfEntrySchema,
  shelfImportResultSchema,
} from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { berlinDate } from "../src/common/berlin-days.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { testOrderNumber } from "./setup/order-number.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ Bookshelf (CHECKLIST 25.6): statuses with dates, progress, private rating / notes /
 * tags, books from elsewhere, reading goals, import (merge, never overwrite), "you
 * already own this" from paid orders, and buying is not reading. Per reader, private.
 */
describe("bookshelf (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const [workId, otherWorkId] = [randomUUID(), randomUUID()];
  const [reader, other] = [randomUUID(), randomUUID()];
  const [paperback, hardcover, otherBook, withdrawn] = [
    randomUUID(),
    randomUUID(),
    randomUUID(),
    randomUUID(),
  ];
  const isbns = [testIsbn(), testIsbn(), testIsbn(), testIsbn()];
  const books = [paperback, hardcover, otherBook, withdrawn];
  const today = berlinDate(new Date());
  const year = Number(today.slice(0, 4));

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `bs-${tag}`, name: "BS genre" } });
    await prisma.work.createMany({
      data: [
        { id: workId, title: "BS" },
        { id: otherWorkId, title: "BS other" },
      ],
    });
    for (const [i, id] of books.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `bs-${tag}-${i}`,
          isbn: isbns[i]!,
          workId: id === otherBook ? otherWorkId : workId,
          genreId,
          title: `BS ${i}`,
          description: "Bookshelf fixture",
          publisher: "Test",
          format: id === hardcover ? "HARDCOVER" : "PAPERBACK",
          language: "en",
          pages: id === hardcover ? 320 : 300,
          publishedYear: 2000,
          priceCents: 1000,
          stock: 2,
          isActive: id !== withdrawn,
        },
      });
    }
    await prisma.user.createMany({
      data: [
        { id: reader, email: `bs-${tag}@example.test`, name: "Bea Reader" },
        { id: other, email: `bs-${tag}-2@example.test`, name: "O" },
      ],
    });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { userId: { in: [reader, other] } } });
      await prisma.user.deleteMany({ where: { id: { in: [reader, other] } } });
      await prisma.product.deleteMany({ where: { id: { in: books } } });
      await prisma.work.deleteMany({ where: { id: { in: [workId, otherWorkId] } } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  beforeEach(() => {
    signedIn = reader;
  });
  afterEach(async () => {
    await prisma.shelfEntry.deleteMany({ where: { userId: { in: [reader, other] } } });
    await prisma.readingGoal.deleteMany({ where: { userId: { in: [reader, other] } } });
    await prisma.order.deleteMany({ where: { userId: { in: [reader, other] } } });
  });

  const api = () => request(app.getHttpServer());
  const path = "/api/v1/account/bookshelf";
  const shelf = async () => bookshelfSchema.parse((await api().get(path).expect(200)).body);
  const add = async (body: object) =>
    shelfEntrySchema.parse((await api().post(path).send(body).expect(201)).body);
  const patch = (id: string, body: object) => api().patch(`${path}/${id}`).send(body);
  const bookInfo = async (productId: string) =>
    shelfBookSchema.parse((await api().get(`${path}/book/${productId}`).expect(200)).body);
  const buy = (productId: string, status = "PAID") => {
    const id = randomUUID();
    return prisma.order.create({
      data: {
        id,
        number: testOrderNumber(id),
        userId: reader,
        email: `bs-${tag}@example.test`,
        status: status as "PAID",
        ...(status === "CANCELLED" && { cancelReason: "CUSTOMER_REQUEST" as const }),
        subtotalCents: 1000,
        shippingCents: 0,
        vatCents: 0,
        totalCents: 1000,
        shippingAddress: { fullName: "R", line1: "Str. 1", postalCode: "10115", city: "Berlin" },
        items: {
          create: {
            productId,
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

  it("signed-in only, private per reader; unknown and withdrawn books are a 404", async () => {
    signedIn = null;
    await api().get(path).expect(401);
    await api().post(path).send({ productId: paperback }).expect(401);
    signedIn = reader;
    await api().post(path).send({ productId: randomUUID() }).expect(404);
    await api().post(path).send({ productId: withdrawn }).expect(404);
    await api().post(path).send({ title: "Only a title" }).expect(400);
    const entry = await add({ productId: paperback, status: "WANT_TO_READ" });
    signedIn = other;
    expect((await shelf()).entries).toEqual([]);
    await patch(entry.id, { status: "READ" }).expect(404);
    await api().delete(`${path}/${entry.id}`).expect(204);
    signedIn = reader;
    expect((await shelf()).entries).toHaveLength(1);
  });

  it("★ statuses fill dates; progress, private rating, notes and tags; one entry per title", async () => {
    const entry = await add({ productId: paperback, status: "WANT_TO_READ" });
    expect(entry).toMatchObject({ title: "BS 0", pages: 300, inShop: true, startedOn: null });
    await api().post(path).send({ productId: hardcover }).expect(409); // same title

    let next = shelfEntrySchema.parse(
      (await patch(entry.id, { status: "READING" }).expect(200)).body,
    );
    expect(next).toMatchObject({ status: "READING", startedOn: today, finishedOn: null });
    await patch(entry.id, { currentPage: 301 }).expect(400);
    next = shelfEntrySchema.parse(
      (
        await patch(entry.id, {
          currentPage: 120,
          rating: 4,
          notes: "  Slow start  ",
          tags: ["Book Club", "book club", " Classics "],
        }).expect(200)
      ).body,
    );
    expect(next).toMatchObject({
      currentPage: 120,
      rating: 4,
      notes: "Slow start",
      tags: ["book club", "classics"],
    });

    // Another edition of the same title: pages follow it. A different title is refused.
    next = shelfEntrySchema.parse(
      (await patch(entry.id, { productId: hardcover }).expect(200)).body,
    );
    expect(next).toMatchObject({ book: { id: hardcover }, pages: 320 });
    await patch(entry.id, { productId: otherBook }).expect(400);
    await patch(entry.id, { title: "Renamed" }).expect(400);

    next = shelfEntrySchema.parse((await patch(entry.id, { status: "READ" }).expect(200)).body);
    expect(next).toMatchObject({ finishedOn: today, currentPage: 320 });
    await patch(entry.id, { startedOn: "2099-01-01" }).expect(400);
    await patch(entry.id, { finishedOn: "2000-01-01" }).expect(400); // before the start
    await patch(entry.id, { notes: "", rating: null }).expect(200);
    expect((await shelf()).entries[0]).toMatchObject({ notes: null, rating: null });
    expect((await shelf()).tags).toEqual(["book club", "classics"]);
  });

  it("★ books from elsewhere: typed in, owned, ISBN-10 stored as 13; edited freely", async () => {
    const entry = await add({
      title: "The Road",
      author: "Cormac McCarthy",
      isbn: "0-307-26543-9",
      pages: 287,
      owned: true,
    });
    expect(entry).toMatchObject({
      book: null,
      inShop: false,
      isbn: "9780307265432",
      owned: true,
      status: null,
      bought: false,
    });
    await api().post(path).send({ title: "X", author: "Y", isbn: "123" }).expect(400);
    const next = shelfEntrySchema.parse(
      (await patch(entry.id, { pages: 300, status: "READ", startedOn: "2025-03-01" }).expect(200))
        .body,
    );
    expect(next).toMatchObject({ pages: 300, currentPage: 300, startedOn: "2025-03-01" });
    await patch(entry.id, { productId: paperback }).expect(400);
  });

  it("★ buying isn't reading; 'you already own this' from paid orders of any edition", async () => {
    await buy(paperback);
    await buy(otherBook, "CANCELLED");
    // An order puts nothing on the shelf.
    expect((await shelf()).entries).toEqual([]);
    // Any edition of the title counts, cancelled orders don't.
    const info = await bookInfo(hardcover);
    expect(info.entry).toBeNull();
    expect(info.purchases).toEqual([expect.objectContaining({ productId: paperback })]);
    expect((await bookInfo(otherBook)).purchases).toEqual([]);
    // On the shelf it says "bought here", still without a status.
    const entry = await add({ productId: hardcover });
    expect(entry).toMatchObject({ bought: true, status: null, owned: false });
    expect((await bookInfo(paperback)).entry?.id).toBe(entry.id);
    signedIn = other;
    expect((await bookInfo(paperback)).purchases).toEqual([]);
  });

  it("reading goals per year: set, change, remove", async () => {
    await api().post(`${path}/goals`).send({ year, target: 24 }).expect(204);
    await api()
      .post(`${path}/goals`)
      .send({ year: year - 1, target: 12 })
      .expect(204);
    await api().post(`${path}/goals`).send({ year, target: 30 }).expect(204);
    await api().post(`${path}/goals`).send({ year, target: 0 }).expect(400);
    expect((await shelf()).goals).toEqual([
      { year, target: 30 },
      { year: year - 1, target: 12 },
    ]);
    await api()
      .post(`${path}/goals`)
      .send({ year: year - 1, target: null })
      .expect(204);
    expect((await shelf()).goals).toEqual([{ year, target: 30 }]);
  });

  it("★ import: shop ISBNs match, the rest come from elsewhere, existing books keep their data", async () => {
    const mine = await add({ productId: paperback, status: "READING", rating: 5 });
    const row = {
      pages: null,
      owned: false,
      startedOn: null,
      finishedOn: null,
      rating: null,
      notes: null,
      tags: [],
    };
    const result = shelfImportResultSchema.parse(
      (
        await api()
          .post(`${path}/import`)
          .send({
            rows: [
              // The hardcover: same title as the paperback on the shelf → merged, not added.
              {
                ...row,
                title: "BS 1",
                author: "A",
                isbn: isbns[1],
                status: "READ",
                rating: 2,
                tags: ["imported"],
              },
              {
                ...row,
                title: "BS other",
                author: "A",
                isbn: isbns[2],
                status: "READ",
                finishedOn: "2024-05-01",
              },
              { ...row, title: "Elsewhere", author: "Someone", isbn: null, status: "WANT_TO_READ" },
              // The same book again, spelled differently: merged into the row above.
              {
                ...row,
                title: "elsewhere ",
                author: "SOMEONE",
                isbn: null,
                status: null,
                owned: true,
              },
            ],
          })
          .expect(200)
      ).body,
    );
    expect(result).toEqual({ added: 2, merged: 2, matched: 2, skipped: 0 });
    const { entries } = await shelf();
    expect(entries).toHaveLength(3);
    expect(entries.find((e) => e.id === mine.id)).toMatchObject({
      status: "READING",
      rating: 5,
      tags: ["imported"],
    });
    expect(entries.find((e) => e.book?.id === otherBook)).toMatchObject({
      status: "READ",
      finishedOn: "2024-05-01",
      currentPage: 300,
    });
    expect(entries.find((e) => e.title === "Elsewhere")).toMatchObject({
      status: "WANT_TO_READ",
      owned: true,
    });

    // Importing the same file again changes nothing.
    await api()
      .post(`${path}/import`)
      .send({ rows: [{ ...row, title: "Elsewhere", author: "Someone", isbn: null, status: null }] })
      .expect(200);
    expect((await shelf()).entries).toHaveLength(3);
  });

  it("gone with the account", async () => {
    await add({ productId: paperback });
    await api().post(`${path}/goals`).send({ year, target: 5 }).expect(204);
    signedIn = other;
    await add({ productId: paperback });
    await prisma.user.delete({ where: { id: other } });
    expect(await prisma.shelfEntry.count({ where: { userId: other } })).toBe(0);
    await prisma.user.create({
      data: { id: other, email: `bs-${tag}-2@example.test`, name: "O" },
    });
    expect(await prisma.shelfEntry.count({ where: { userId: reader } })).toBe(1);
  });
});
