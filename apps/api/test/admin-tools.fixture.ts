import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import type { App } from "supertest/types.js";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { RedisService } from "../src/redis/redis.service.js";
import { startAdminToolsApp } from "./admin-tools-app.fixture.js";
import { seedTestData } from "./admin-tools-data.fixture.js";

export function setup() {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const genreId = randomUUID();
  const workId = randomUUID();
  const book = randomUUID();
  const authorIds: string[] = [randomUUID(), randomUUID(), randomUUID()];
  const logIds: string[] = [];
  const isbnKeys: string[] = [];
  let role: "ADMIN" | "CUSTOMER" = "ADMIN";

  const checks: string[][] = [];
  const invalidated: string[][] = [];
  /** Open Library's answers by path; a function may throw (Open Library down). */
  const openLibrary = new Map<string, unknown>();
  const requested: string[] = [];

  beforeAll(async () => {
    app = await startAdminToolsApp(openLibrary, requested, checks, invalidated, () => role);
    prisma = app.get(PrismaService);
    await app.get(RedisService).ping(); // connect now: the first command after boot skips the cache

    await seedTestData(prisma, { genreId, tag, workId, book, authorIds });
  }, 60_000);

  beforeEach(() => {
    role = "ADMIN";
    checks.length = 0;
    invalidated.length = 0;
    requested.length = 0;
    openLibrary.clear();
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.searchLog.deleteMany({ where: { id: { in: logIds } } });
      await prisma.product.deleteMany({ where: { id: book } });
      await prisma.author.deleteMany({ where: { id: { in: authorIds } } });
      await prisma.work.deleteMany({ where: { id: workId } });
      await prisma.genre.deleteMany({ where: { id: genreId } });
    }
    const redis = app?.get(RedisService);
    if (redis?.isReady && isbnKeys.length) await redis.del(...isbnKeys);
    await app?.close();
  });

  const api = () => request(app.getHttpServer());

  return {
    get role() {
      return role;
    },
    set role(value: typeof role) {
      role = value;
    },
    api,
    book,
    checks,
    invalidated,
    tag,
    get prisma() {
      return prisma;
    },
    logIds,
    get app() {
      return app;
    },
    authorIds,
    isbnKeys,
    openLibrary,
    requested,
  };
}
