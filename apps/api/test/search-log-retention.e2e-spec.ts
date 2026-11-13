import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { loadConfig } from "../src/config/config.module.js";
import { SearchLogRetentionService } from "../src/modules/search/search-log-retention.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { MaintenanceJobs } from "../src/queues/maintenance.jobs.js";

/** ★ Search logs older than the retention period are deleted; newer ones stay. */
describe("search log retention (database + Redis)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = `retention-${randomUUID()}`;
  const day = 24 * 60 * 60 * 1000;
  const ids = { old: randomUUID(), edge: randomUUID(), recent: randomUUID() };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    const now = Date.now();
    const ages = {
      old: SEARCH_LOG_RETENTION_DAYS + 5,
      edge: SEARCH_LOG_RETENTION_DAYS - 1,
      recent: 1,
    };
    for (const [name, days] of Object.entries(ages) as [keyof typeof ids, number][]) {
      await prisma.searchLog.create({
        data: {
          id: ids[name],
          query: tag,
          parsedFilters: {},
          resultIds: [],
          latencyMs: 1,
          createdAt: new Date(now - days * day),
        },
        select: { id: true },
      });
    }
  });

  afterAll(async () => {
    await prisma?.searchLog.deleteMany({ where: { query: tag } });
    await app?.close();
  });

  it("purge keeps the last 90 days and deletes the rest", async () => {
    await app.get(SearchLogRetentionService).purge();
    const left = await prisma.searchLog.findMany({ where: { query: tag }, select: { id: true } });
    expect(left.map((r) => r.id).sort()).toEqual([ids.edge, ids.recent].sort());
  });

  it("the worker runs the purge as a nightly sweep, Berlin time", async () => {
    const sweep = app
      .get(MaintenanceJobs)
      .sweeps()
      .find((s) => s.name === "purge-search-logs");
    expect(sweep).toMatchObject({ pattern: "15 3 * * *", tz: "Europe/Berlin" });
    await expect(sweep!.run()).resolves.toMatchObject({ deleted: expect.any(Number) as number });
  });
});
