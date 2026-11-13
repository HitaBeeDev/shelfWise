import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, Queue, Worker } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { GuestCartRetentionService } from "../modules/cart/guest-cart-retention.service.js";
import { SearchLogRetentionService } from "../modules/search/search-log-retention.service.js";
import { QUEUE_DEFAULTS, QUEUES, workerConnection } from "./queues.js";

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
 * The `maintenance` queue: started by the worker process only (src/worker.ts), never by
 * the API. Failed runs are retried with backoff and kept for inspection.
 */
@Injectable()
export class MaintenanceJobs implements OnModuleDestroy {
  private readonly log = new Logger("Maintenance");
  private queue: Queue | undefined;
  private worker: Worker | undefined;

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

  /** Registers the schedules and starts processing. */
  async start(): Promise<void> {
    const connection = workerConnection(this.config.env.REDIS_URL);
    this.queue = new Queue(MAINTENANCE_QUEUE, { connection });
    for (const [name, pattern] of Object.entries(MAINTENANCE_SCHEDULES)) {
      await this.queue.upsertJobScheduler(
        name,
        { pattern, tz: "Europe/Berlin" },
        {
          name,
          opts: { ...QUEUE_DEFAULTS.maintenance, removeOnComplete: 30 },
        },
      );
    }
    this.worker = new Worker(MAINTENANCE_QUEUE, (job: Job) => this.run(job.name), { connection });
    this.worker.on("failed", (job, error) => {
      this.log.error(`${job?.name ?? "job"} failed: ${error.message}`);
    });
    this.log.log(`Scheduled: ${Object.keys(MAINTENANCE_SCHEDULES).join(", ")}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.queue?.close();
  }
}
