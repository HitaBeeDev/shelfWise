import { readFileSync } from "node:fs";

import { SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";

import type { PrismaService } from "../../prisma/prisma.service.js";
import { MAINTENANCE_SCHEDULES, MaintenanceJobs } from "../../queues/maintenance.jobs.js";
import type { GuestCartRetentionService } from "../cart/guest-cart-retention.service.js";
import type { DemoVisitors } from "../demo/demo-visitors.service.js";
import { SearchLogRetentionService } from "./search-log-retention.service.js";

describe("★ privacy promise: search logs", () => {
  it("are not linked to a user: the model has no user, email, IP or session field", () => {
    const schema = readFileSync(
      new URL("../../../prisma/models/product-search.prisma", import.meta.url),
      "utf8",
    );
    const block = /^model SearchLog \{([\s\S]*?)^\}/m.exec(schema)![1]!;
    const fields = [...block.matchAll(/^ {2}(\w+)\s/gm)].map((m) => m[1]);
    expect(fields).toEqual([
      "id",
      "query",
      "parsedFilters",
      "resultIds",
      "clickedId",
      "latencyMs",
      "createdAt",
    ]);
    // Field names only (the comments mention "the user who clicked").
    for (const field of fields) expect(field).not.toMatch(/user|email|^ip|session|token/i);
    expect(block).not.toMatch(/@relation|\bUser\b/);
  });

  it("are kept for the 90 days the retention limit sets", () => {
    expect(SEARCH_LOG_RETENTION_DAYS).toBe(90);
  });

  it("purge deletes exactly what is older than the retention period", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 3 });
    const service = new SearchLogRetentionService({
      searchLog: { deleteMany },
    } as unknown as PrismaService);
    const now = new Date("2026-11-11T03:15:00.000Z");
    expect(await service.purge(now)).toBe(3);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { createdAt: { lt: new Date("2026-08-13T03:15:00.000Z") } }, // now − 90 days
    });
  });
});

describe("MaintenanceJobs", () => {
  const purge = vi.fn().mockResolvedValue(7);
  const jobs = new MaintenanceJobs(
    {
      purge,
    } as unknown as SearchLogRetentionService,
    { purge: vi.fn() } as unknown as GuestCartRetentionService,
    { purgeExpired: vi.fn() } as unknown as DemoVisitors,
  );

  it("runs the search-log purge daily at night", async () => {
    expect(MAINTENANCE_SCHEDULES["purge-search-logs"]).toBe("15 3 * * *");
    expect(await jobs.run("purge-search-logs")).toEqual({ deleted: 7 });
  });

  it("fails loudly on an unknown job name", async () => {
    await expect(jobs.run("drop-everything")).rejects.toThrow("Unknown maintenance job");
  });

  it("runs each purge as a sweep, Berlin time (SweepScheduler, not a BullMQ job)", () => {
    expect(jobs.sweeps().map(({ name, pattern, tz }) => ({ name, pattern, tz }))).toEqual([
      { name: "purge-search-logs", pattern: "15 3 * * *", tz: "Europe/Berlin" },
      { name: "purge-guest-carts", pattern: "30 3 * * *", tz: "Europe/Berlin" },
      { name: "purge-demo-visitors", pattern: "*/30 * * * *", tz: "Europe/Berlin" },
    ]);
  });
});
