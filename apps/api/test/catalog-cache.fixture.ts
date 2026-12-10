import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { cacheTags } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { RedisService } from "../src/redis/redis.service.js";
import { seedTestData } from "./catalog-cache-data.fixture.js";

export type Detail = { priceCents: number; work: { title: string } };

export function setup(redisDb = 1) {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let redis: RedisService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const [a, b] = [randomUUID(), randomUUID()];
  const authorId = randomUUID();
  const slug = (id: string) => `cache-${tag}-${id === a ? "a" : "b"}`;

  beforeAll(async () => {
    // Its own Redis database: other test files invalidate the shared `books` tag while
    // they run (sales, restocks, edits), which would drop this file's entries mid-test.
    const env = loadConfig().env;
    const isolated = new RedisService({
      env: { ...env, REDIS_URL: `${env.REDIS_URL.replace(/\/\d*$/, "")}/${redisDb}` },
    });
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RedisService)
      .useValue(isolated)
      .compile();
    app = module.createNestApplication();
    configureApp(app, env);
    await app.init();
    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    await seedTestData(prisma, { genreId, tag, workId, authorId, a, b, slug });
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.product.deleteMany({ where: { id: { in: [a, b] } } });
      await prisma.author.deleteMany({ where: { id: authorId } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
      await app
        .get(CacheInvalidationService)
        .invalidate([
          cacheTags.books,
          cacheTags.genres,
          cacheTags.book(slug(a)),
          cacheTags.book(slug(b)),
          cacheTags.work(workId),
        ]);
    }
    await app?.close();
  });

  const api = () => request(app.getHttpServer());
  const price = (id: string, priceCents: number) =>
    prisma.product.update({ where: { id }, data: { priceCents }, select: { id: true } });
  const invalidate = (...tags: string[]) => app.get(CacheInvalidationService).invalidate(tags);

  return {
    api,
    slug,
    a,
    price,
    get redis() {
      return redis;
    },
    invalidate,
    b,
    get prisma() {
      return prisma;
    },
    workId,
    tag,
    get app() {
      return app;
    },
    authorId,
  };
}
