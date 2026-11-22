import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { authorDetailSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Author page on isolated fixtures: credits in any role, inactive books hidden. */
describe("GET /authors/:slug (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `author-test-${randomUUID()}`;
  const authorId = randomUUID();
  const genreId = randomUUID();
  const workId = randomUUID();
  // [published year, active, role]
  const books = {
    older: [2001, true, "AUTHOR"],
    newer: [2010, true, "EDITOR"],
    soldOut: [2005, true, "TRANSLATOR"],
    inactive: [2020, false, "AUTHOR"],
  } as const;
  const ids = Object.fromEntries(Object.keys(books).map((n) => [n, randomUUID()])) as Record<
    keyof typeof books,
    string
  >;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
    await prisma.author.create({
      data: { id: authorId, slug: key, name: "Test Author", bio: "Bio" },
    });
    await prisma.work.create({ data: { id: workId, title: "Test Work" } });
    for (const [name, [year, isActive, role]] of Object.entries(books)) {
      await prisma.product.create({
        data: {
          id: ids[name as keyof typeof books],
          slug: `${key}-${name.toLowerCase()}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: name,
          description: "Private author page fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: year,
          priceCents: 1000,
          stock: name === "soldOut" ? 0 : 1,
          isActive,
          authorNames: "Test Author",
          authors: { create: { authorId, role, position: 0 } },
        },
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: Object.values(ids) } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("returns the author with active books in any role, newest first", async () => {
    const response = await request(app.getHttpServer()).get(`/api/v1/authors/${key}`).expect(200);
    const author = authorDetailSchema.parse(response.body);
    expect(author).toMatchObject({ id: authorId, slug: key, name: "Test Author", bio: "Bio" });
    expect(author.books.map((b) => b.id)).toEqual([ids.newer, ids.soldOut, ids.older]);
  });

  it("★ returns the Commons portrait with its credit, and none for a malformed one (CHECKLIST 25.5)", async () => {
    const photo = {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/T.jpg/500px-T.jpg",
      width: 400,
      height: 500,
      credit: "Jane Doe",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:T.jpg",
    };
    const withPhoto = randomUUID();
    const broken = randomUUID();
    await prisma.author.createMany({
      data: [
        { id: withPhoto, slug: `${key}-photo`, name: "Pictured", photo },
        // A non-Commons URL (or any shape the schema no longer accepts) shows no photo.
        {
          id: broken,
          slug: `${key}-broken`,
          name: "Broken",
          photo: { ...photo, url: "https://evil.example/x.jpg" },
        },
      ],
    });
    try {
      const get = async (slug: string) =>
        authorDetailSchema.parse(
          (await request(app.getHttpServer()).get(`/api/v1/authors/${slug}`).expect(200)).body,
        );
      expect((await get(`${key}-photo`)).photo).toEqual(photo);
      expect((await get(`${key}-broken`)).photo).toBeNull();
      expect((await get(key)).photo).toBeNull();
    } finally {
      await prisma.author.deleteMany({ where: { id: { in: [withPhoto, broken] } } });
    }
  });

  it("404s for an unknown author", async () => {
    await request(app.getHttpServer()).get("/api/v1/authors/missing-author").expect(404);
  });
});
