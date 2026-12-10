import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmbeddingService } from "../src/embeddings/embedding.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { clearTestData } from "./search-cleanup.fixture.js";
import { seedTestData } from "./search-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().replaceAll("-", "").replace(/\d/g, "").slice(0, 6);
  const authorName = `Qelvin Marrowby${tag}`;
  const authorId = randomUUID();
  const genreId = randomUUID();
  const works = [randomUUID(), randomUUID(), randomUUID()];
  const books = {
    germanCheap: {
      work: 0,
      title: `Frostnacht ${tag}`,
      language: "de",
      price: 1200,
      desc: "Ein Mord im verschneiten Bergdorf.",
    },
    germanPricey: {
      work: 1,
      title: `Eisherz ${tag}`,
      language: "de",
      price: 2400,
      desc: "Eine Kommissarin ermittelt im Winter.",
    },
    english: {
      work: 2,
      title: `Snowbound ${tag}`,
      language: "en",
      price: 1100,
      desc: "A detective in a snowed-in village.",
    },
  } as const;
  const ids = Object.fromEntries(Object.keys(books).map((k) => [k, randomUUID()])) as Record<
    keyof typeof books,
    string
  >;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    const embeddings = app.get(EmbeddingService);
    await seedTestData(prisma, {
      genreId,
      tag,
      authorId,
      authorName,
      works,
      books,
      ids,
      embeddings,
    });
  }, 120_000);

  afterAll(async () => {
    if (prisma) await clearTestData(prisma, tag, ids, works, authorId, genreId);
    await app?.close();
  });

  const get = async (q: string, extra: Record<string, string> = {}) => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/search")
      .query({ q, ...extra })
      .expect(200);
    return searchResponseSchema.parse(res.body);
  };

  return {
    get,
    tag,
    ids,
    authorId,
    authorName,
    get app() {
      return app;
    },
    get prisma() {
      return prisma;
    },
  };
}
