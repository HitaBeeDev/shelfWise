import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { GUEST_CART_RETENTION_DAYS } from "@shelfwise/shared";

import type { PrismaService } from "../../prisma/prisma.service.js";
import { MAINTENANCE_SCHEDULES, MaintenanceJobs } from "../../queues/maintenance.jobs.js";
import type { DemoVisitors } from "../demo/demo-visitors.service.js";
import type { SearchLogRetentionService } from "../search/search-log-retention.service.js";
import { GuestCartRetentionService } from "./guest-cart-retention.service.js";
import { GUEST_CART_MAX_AGE_SECONDS } from "./guest-cookie.js";

describe("★ privacy promise: guest carts", () => {
  it("are kept for the 30 days the privacy page states, and so is their cookie", () => {
    expect(GUEST_CART_RETENTION_DAYS).toBe(30);
    expect(GUEST_CART_MAX_AGE_SECONDS).toBe(30 * 24 * 60 * 60);
  });

  it("purge deletes only guest carts unused for longer than that", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 4 });
    const service = new GuestCartRetentionService({
      cart: { deleteMany },
    } as unknown as PrismaService);
    expect(await service.purge(new Date("2026-11-12T03:30:00.000Z"))).toBe(4);
    expect(deleteMany).toHaveBeenCalledWith({
      where: { userId: null, updatedAt: { lt: new Date("2026-10-13T03:30:00.000Z") } },
    });
  });

  it("run daily at night in the maintenance job", async () => {
    const purge = vi.fn().mockResolvedValue(2);
    const jobs = new MaintenanceJobs(
      { purge: vi.fn() } as unknown as SearchLogRetentionService,
      { purge } as unknown as GuestCartRetentionService,
      { purgeExpired: vi.fn() } as unknown as DemoVisitors,
    );
    expect(MAINTENANCE_SCHEDULES["purge-guest-carts"]).toBe("30 3 * * *");
    expect(await jobs.run("purge-guest-carts")).toEqual({ deleted: 2 });
  });
});

describe("★ privacy promise: cookie names", () => {
  /** Every non-test source file under a directory. */
  const sources = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
      return /\.(ts|tsx)$/.test(name) && !/\.(spec|test)\.tsx?$/.test(name) ? [path] : [];
    });

  it("come only from COOKIES in packages/shared, as listed on the privacy page", () => {
    const root = new URL("../../../../", import.meta.url).pathname;
    const offenders = ["api/src", "web/src"]
      .flatMap((dir) => sources(join(root, dir)))
      .filter((file) => /["'`]sw_/.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
