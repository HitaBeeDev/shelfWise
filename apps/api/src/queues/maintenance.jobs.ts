import { Injectable } from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { GuestCartRetentionService } from "../modules/cart/guest-cart-retention.service.js";
import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import { QUEUES } from "./queues.js";
import type { Sweep } from "./sweeps.js";

export const MAINTENANCE_QUEUE = QUEUES.maintenance;

/** Europe/Berlin, at night. */
export const MAINTENANCE_SCHEDULES = {
  /** Promised in the privacy policy. */
  "purge-search-logs": "15 3 * * *",
  /** Promised in the privacy policy. */
  "purge-guest-carts": "30 3 * * *",
} as const;
export type MaintenanceJobName = keyof typeof MAINTENANCE_SCHEDULES;

/**
 * Run on SweepScheduler timers, not as BullMQ jobs; the `maintenance` queue is kept for
 * one-off jobs. The next night's run is the retry.
 */
@Injectable()
export class MaintenanceJobs {
  constructor(
    private readonly config: AppConfig,
    private readonly searchLogs: SearchLogRetentionService,
    private readonly guestCarts: GuestCartRetentionService,
  ) {}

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

  sweeps(): Sweep[] {
    return Object.entries(MAINTENANCE_SCHEDULES).map(([name, pattern]) => ({
      name,
      pattern,
      tz: "Europe/Berlin",
      run: () => this.run(name),
    }));
  }
}
