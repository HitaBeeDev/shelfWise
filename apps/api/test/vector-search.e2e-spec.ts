import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { upsertEmbedding } from "../src/embeddings/store.js";
import { VectorSearchService } from "../src/modules/search/vector-search.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { testIsbn } from "./setup/isbn.js";

/** Strict filters never starve the list: an exact scan filters first, then ranks. */
describe("vector search (database)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let search: VectorSearchService;
  let model: string;
  const key = `vec-${randomUUID().slice(0, 8)}`;
  const genreId = randomUUID();
  const workId = randomUUID();
  /** 60 books right next to the query but over budget, 3 far away but in budget, 1 old model. */
  const near = Array.from({ length: 60 }, () => randomUUID());
  const far = Array.from({ length: 3 }, () => randomUUID());
  const oldModel = randomUUID();
  const all = [...near, ...far, oldModel];

  /** Unit vector mostly along axis `main`, tilted toward axis 1 by `tilt`. */
  const vec = (main: number, tilt: number) => {
    const v = Array.from({ length: 384 }, () => 0);
    v[main] = Math.cos(tilt);
    v[1] = (v[1] ?? 0) + Math.sin(tilt);
    return v;
  };
  const query = vec(0, 0);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    search = app.get(VectorSearchService);
    model = app.get(EmbeddingService).model;
    await prisma.genre.create({ data: { id: genreId, slug: key, name: "Test" } });
    await prisma.work.create({ data: { id: workId, title: "W" } });
    const rows = [
      ...near.map((id, i) => ({ id, price: 2000, v: vec(0, 0.01 + i * 0.001), m: model })),
      ...far.map((id, i) => ({ id, price: 900, v: vec(0, 1.2 + i * 0.1), m: model })),
      { id: oldModel, price: 900, v: vec(0, 0), m: "old/model" },
    ];
    for (const [i, row] of rows.entries()) {
      await prisma.product.create({
        data: {
          id: row.id,
          slug: `${key}-${i}`,
          isbn: testIsbn(),
          workId,
          genreId,
          title: `Vector ${i}`,
          description: "Private vector search fixture",
          publisher: "Test",
          format: "PAPERBACK",
          language: "en",
          pages: 100,
          publishedYear: 2000,
          priceCents: row.price,
          stock: 1,
        },
      });
      // Upsert: a worker from another test file may have embedded the book already.
      await upsertEmbedding(prisma, {
        productId: row.id,
        vector: row.v,
        model: row.m,
        contentHash: "0".repeat(64),
      });
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: all } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    await app?.close();
  });

  it("returns every in-budget book even when 60 nearer ones are over budget", async () => {
    const hits = await search.search(query, { priceMaxCents: 1000, genre: key });
    expect(hits.map((h) => h.id)).toEqual(far); // nearest first, old-model row ignored
    expect(hits[0]!.distance).toBeLessThan(hits[2]!.distance);
  });

  it("ranks by distance without filters, and respects the limit", async () => {
    const hits = await search.search(query, { genre: key }, {}, 5);
    expect(hits.map((h) => h.id)).toEqual(near.slice(0, 5));
  });
});
