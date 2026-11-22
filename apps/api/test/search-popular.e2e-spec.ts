import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { searchPopularResponseSchema } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import {
  POPULAR_SEARCHES_DAYS,
  PopularSearchesService,
} from "../src/modules/search/popular-searches.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * ★ `GET /search/popular` against Postgres. The rows are dated in 2100 and the service is
 * asked "as of" then, so other searches in the database can't get in the way.
 */
describe("popular searches (e2e)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().replaceAll("-", "").slice(0, 8);
  const now = new Date("2100-06-30T12:00:00Z");
  const day = 86_400_000;
  const BOOK = randomUUID();
  const rows: { query: string; found?: boolean; daysAgo?: number }[] = [
    // Typed four ways, one query: case and spacing don't split it.
    { query: `Krimi ${tag}` },
    { query: `krimi  ${tag}` },
    { query: ` KRIMI ${tag} ` },
    { query: `krimi ${tag}` },
    ...Array.from({ length: 3 }, () => ({ query: `fantasy ${tag}` })),
    // Only twice: below the minimum.
    ...Array.from({ length: 2 }, () => ({ query: `my private thing ${tag}` })),
    // Often, but found nothing.
    ...Array.from({ length: 5 }, () => ({ query: `hörbuch ${tag}`, found: false })),
    // Often, but too long ago.
    ...Array.from({ length: 5 }, () => ({
      query: `old ${tag}`,
      daysAgo: POPULAR_SEARCHES_DAYS + 1,
    })),
    // Often, but an ISBN.
    ...Array.from({ length: 5 }, () => ({ query: "978-3-16-148410-0" })),
  ];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.searchLog.createMany({
      data: rows.map((row) => ({
        query: row.query,
        parsedFilters: {},
        resultIds: row.found === false ? [] : [BOOK],
        latencyMs: 1,
        createdAt: new Date(now.getTime() - (row.daysAgo ?? 1) * day),
      })),
    });
  });

  afterAll(async () => {
    await prisma?.searchLog.deleteMany({ where: { createdAt: { gte: new Date("2099-01-01") } } });
    await app?.close();
  });

  it("ranks queries that found books by how often they were typed, normalised", async () => {
    const { queries } = await app.get(PopularSearchesService).load(now);
    expect(queries).toEqual([`krimi ${tag}`, `fantasy ${tag}`]);
  });

  it("serves the list over HTTP in the contract's shape", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/search/popular").expect(200);
    const { queries } = searchPopularResponseSchema.parse(res.body);
    // Rows dated 2100 are in the future for the live endpoint, so none of them show.
    expect(queries.some((q) => q.includes(tag))).toBe(false);
  });
});
