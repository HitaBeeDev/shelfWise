import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { wishlistSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";
import { signedInAs } from "./setup/sign-in.js";

/**
 * ★ The wishlist (CHECKLIST 25.6, core): per reader and per edition, newest first,
 * idempotent, today's price and stock, withdrawn books hidden, gone with the account.
 */
describe("wishlist (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let signedIn: string | null = null;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const [reader, other] = [randomUUID(), randomUUID()];
  const [paperback, hardcover, withdrawn] = [randomUUID(), randomUUID(), randomUUID()];
  const books = [paperback, hardcover, withdrawn];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.use(signedInAs(app, () => (signedIn ? { id: signedIn, role: "CUSTOMER" } : null)));
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: `wl-${tag}`, name: "WL genre" } });
    await prisma.work.create({ data: { id: workId, title: "WL" } });
    for (const [i, id] of books.entries()) {
      await prisma.product.create({
        data: {
          id,
          slug: `wl-${tag}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `WL ${i}`,
          description: "Wishlist fixture",
          publisher: "Test",
          format: i === 1 ? "HARDCOVER" : "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000 + i * 1000,
          stock: 2,
          isActive: id !== withdrawn,
        },
      });
    }
    await prisma.user.createMany({
      data: [
        { id: reader, email: `wl-${tag}@example.test`, name: "W" },
        { id: other, email: `wl-${tag}-2@example.test`, name: "O" },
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
  const list = async () =>
    wishlistSchema.parse((await api().get("/api/v1/account/wishlist").expect(200)).body).items;
  const add = (productId: string) => api().post("/api/v1/account/wishlist").send({ productId });

  it("signed-in only; unknown and withdrawn books are a 404", async () => {
    signedIn = null;
    await api().get("/api/v1/account/wishlist").expect(401);
    await add(paperback).expect(401);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(401);
    signedIn = reader;
    await add(randomUUID()).expect(404);
    await add("nope").expect(404);
    await add(withdrawn).expect(404);
  });

  it("adds editions newest first, idempotently, with today's price and stock", async () => {
    await add(paperback).expect(204);
    await add(hardcover).expect(204);
    await add(paperback).expect(204); // again: no duplicate, keeps its place
    const items = await list();
    expect(items.map((i) => i.book.id)).toEqual([hardcover, paperback]);
    expect(items[0]!.book).toMatchObject({ format: "HARDCOVER", priceCents: 2000, stock: 2 });

    await prisma.product.update({ where: { id: hardcover }, data: { priceCents: 2500, stock: 0 } });
    expect((await list())[0]!.book).toMatchObject({ priceCents: 2500, stock: 0 });
  });

  it("is per reader, and removing is idempotent", async () => {
    signedIn = other;
    expect(await list()).toEqual([]);
    signedIn = reader;
    await api().delete(`/api/v1/account/wishlist/${hardcover}`).expect(204);
    await api().delete(`/api/v1/account/wishlist/${hardcover}`).expect(204);
    await api().delete("/api/v1/account/wishlist/nope").expect(204);
    expect((await list()).map((i) => i.book.id)).toEqual([paperback]);
  });

  it("hides a book once it's withdrawn, and the rows go with the account", async () => {
    await prisma.wishlistItem.create({ data: { userId: reader, productId: withdrawn } });
    expect((await list()).map((i) => i.book.id)).toEqual([paperback]);
    await prisma.wishlistItem.create({ data: { userId: other, productId: paperback } });
    await prisma.user.delete({ where: { id: other } });
    expect(await prisma.wishlistItem.count({ where: { userId: other } })).toBe(0);
  });
});
