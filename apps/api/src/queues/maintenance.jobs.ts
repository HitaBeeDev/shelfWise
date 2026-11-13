import { Injectable } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { GuestCartRetentionService } from "../modules/cart/guest-cart-retention.service.js";
import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import { QUEUES } from "./queues.js";
import type { Sweep } from "./sweeps.js";

export const MAINTENANCE_QUEUE = QUEUES.maintenance;

/**
 * Daily housekeeping, scheduled with BullMQ job schedulers (idempotent: re-registering on
 * every worker start updates the one schedule instead of adding another). Times in
 * Europe/Berlin, at night.
 */
export const MAINTENANCE_SCHEDULES = {
  /** ★ Privacy promise: search logs older than SEARCH_LOG_RETENTION_DAYS. */
  "purge-search-logs": "15 3 * * *",
  /** ★ Privacy promise: guest carts unused for GUEST_CART_RETENTION_DAYS. */
  "purge-guest-carts": "30 3 * * *",
} as const;
export type MaintenanceJobName = keyof typeof MAINTENANCE_SCHEDULES;

/**
 * The nightly retention purges. They run on in-process timers in the worker
 * (SweepScheduler, CHECKLIST 15 Upstash quota), not as BullMQ jobs: the `maintenance`
 * queue stays declared for one-off maintenance jobs but has none today. A failed run is
 * logged and the next night's run is the retry.
 */
@Injectable()
export class MaintenanceJobs {
  constructor(
    private readonly config: AppConfig,
    private readonly searchLogs: SearchLogRetentionService,
    private readonly guestCarts: GuestCartRetentionService,
  ) {}

  /** Runs one job by name. */
  async run(name: string): Promise<unknown> {
    switch (name as MaintenanceJobName) {
      case "purge-search-logs":
        return { deleted: await this.searchLogs.purge() };
      case "purge-guest-carts":
        return { deleted: await this.guestCarts.purge() };
      default:
        throw new Error(`Unknown maintenance job: ${name}`);
    }
  }

  /** The nightly purges, run on timers in the worker (SweepScheduler), Berlin time. */
  sweeps(): Sweep[] {
    return Object.entries(MAINTENANCE_SCHEDULES).map(([name, pattern]) => ({
      name,
      pattern,
      tz: "Europe/Berlin",
      run: () => this.run(name),
    }));
  }
}
