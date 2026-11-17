import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cacheTags, genreTreeSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Genre tree counts on isolated fixtures: inactive books excluded, sold-out counted. */
describe("GET /genres (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const key = `genre-test-${randomUUID()}`;
  const parentId = randomUUID();
  const childId = randomUUID();
  const workId = randomUUID();
  // [on parent?, stock, active]
  const books = [
    [true, 1, true],
    [false, 1, true],
    [false, 0, true],
    [false, 1, false],
  ] as const;
  const ids = books.map(() => randomUUID());

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.genre.create({ data: { id: parentId, slug: key, name: "Test parent" } });
    await prisma.genre.create({
      data: { id: childId, slug: `${key}-child`, name: "Test child", parentId },
    });
    await prisma.work.create({ data: { id: workId, title: "Test Work" } });
    for (const [i, [onParent, stock, isActive]] of books.entries()) {
      await prisma.product.create({
        data: {
          id: ids[i],
          slug: `${key}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId: onParent ? parentId : childId,
          title: `Test ${i}`,
          description: "Private genre tree fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: 1000,
          stock,
          isActive,
        },
      });
    }
    // Written straight to the database: drop the cached tree, as an admin write would
    // (the genre tree is cached, CHECKLIST 16).
    await app.get(CacheInvalidationService).invalidate([cacheTags.genres]);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: childId } });
      await prisma.genre.deleteMany({ where: { id: parentId } });
    }
    await app?.close();
  });

  it("nests the child and counts active books, the parent including its children", async () => {
    const response = await request(app.getHttpServer()).get("/api/v1/genres").expect(200);
    const tree = genreTreeSchema.parse(response.body);
    const parent = tree.find((g) => g.id === parentId);
    expect(parent).toMatchObject({ slug: key, parentId: null, bookCount: 3 });
    expect(parent?.children).toEqual([
      { id: childId, slug: `${key}-child`, name: "Test child", parentId, bookCount: 2 },
    ]);
    expect(tree.some((g) => g.id === childId)).toBe(false);
  });
});
