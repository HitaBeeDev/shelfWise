import { Injectable } from "@nestjs/common";

import { GuestCartRetentionService } from "../modules/cart/guest-cart-retention.service.js";
import { DemoVisitors } from "../modules/demo/demo-visitors.service.js";
import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import type { Sweep } from "./sweeps.js";

/** Europe/Berlin. */
export const MAINTENANCE_SCHEDULES = {
  /** Promised in the privacy policy. */
  "purge-search-logs": "15 3 * * *",
  /** Promised in the privacy policy. */
  "purge-guest-carts": "30 3 * * *",
  "purge-demo-visitors": "*/30 * * * *",
} as const;
export type MaintenanceJobName = keyof typeof MAINTENANCE_SCHEDULES;

/**
 * Run on SweepScheduler timers, not as BullMQ jobs; the `maintenance` queue is kept for
 * one-off jobs. The next night's run is the retry.
 */
@Injectable()
export class MaintenanceJobs {
  constructor(
    private readonly searchLogs: SearchLogRetentionService,
    private readonly guestCarts: GuestCartRetentionService,
    private readonly demo: DemoVisitors,
  ) {}

  async run(name: string): Promise<unknown> {
    switch (name as MaintenanceJobName) {
      case "purge-search-logs":
        return { deleted: await this.searchLogs.purge() };
      case "purge-guest-carts":
        return { deleted: await this.guestCarts.purge() };
      case "purge-demo-visitors":
        return { deleted: await this.demo.purgeExpired() };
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
