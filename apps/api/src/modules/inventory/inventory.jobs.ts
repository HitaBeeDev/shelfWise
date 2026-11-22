import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../../config/config.module.js";
import {
  CHECK_STOCK_JOB,
  type CheckStockJob,
  SWEEP_LOW_STOCK_EVERY,
  SWEEP_LOW_STOCK_JOB,
} from "../../queues/inventory.queue.js";
import { QUEUES, workerOptions } from "../../queues/queues.js";
import type { Sweep } from "../../queues/sweeps.js";
import { BackInStockService } from "./back-in-stock.service.js";
import { type LowStockAlert, LowStockService } from "./low-stock.service.js";
import { NewBookNoticesService } from "./new-book-notices.service.js";
import { WishlistAlertsService } from "./wishlist-alerts.service.js";

/**
 * The `inventory` queue's processor (CHECKLIST 15), worker process only: stock checks
 * after stock changes. The hourly sweep runs on a timer (`sweeps()` → SweepScheduler).
 */
@Injectable()
export class InventoryJobs implements OnModuleDestroy {
  private readonly log = new Logger("InventoryJobs");
  private worker: Worker<Partial<CheckStockJob>> | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly lowStock: LowStockService,
    private readonly backInStock: BackInStockService,
    private readonly newBooks: NewBookNoticesService,
    private readonly wishlistAlerts: WishlistAlertsService,
  ) {}

  /**
   * Runs one job by name (the worker calls it; tests too). A stock change can mean a
   * low-stock alert (stock went down), back-in-stock notices (stock went up) and, for a
   * book in stock for the first time, new-book notices to followers (CHECKLIST 25.5), and
   * restock / price emails for wishlists with them on (CHECKLIST 25.6); the sweep is the
   * backstop for all of them.
   */
  async run(job: Pick<Job<Partial<CheckStockJob>>, "name" | "data">): Promise<{
    alerts: LowStockAlert[];
    notices: number;
    newBooks: number;
    wishlistAlerts: number;
  }> {
    if (job.name === SWEEP_LOW_STOCK_JOB) {
      return {
        alerts: await this.lowStock.sweep(),
        notices: await this.backInStock.sweep(),
        newBooks: await this.newBooks.sweep(),
        wishlistAlerts: await this.wishlistAlerts.sweep(),
      };
    }
    if (job.name === CHECK_STOCK_JOB && job.data.productIds) {
      const ids = job.data.productIds;
      return {
        alerts: await this.lowStock.check(ids),
        notices: await this.backInStock.notify(ids),
        newBooks: await this.newBooks.announce(ids),
        wishlistAlerts: await this.wishlistAlerts.check(ids),
      };
    }
    throw new UnrecoverableError(`Unknown inventory job: ${job.name}`);
  }

  /** The hourly low-stock / back-in-stock backstop, on a timer in the worker (SweepScheduler). */
  sweeps(): Sweep[] {
    return [
      {
        name: SWEEP_LOW_STOCK_JOB,
        pattern: SWEEP_LOW_STOCK_EVERY,
        run: () => this.run({ name: SWEEP_LOW_STOCK_JOB, data: {} }),
      },
    ];
  }

  /** Starts processing the `inventory` queue: stock checks (worker process only). */
  start(): void {
    this.worker = new Worker<Partial<CheckStockJob>>(QUEUES.inventory, (job) => this.run(job), {
      ...workerOptions(this.config.env.REDIS_URL),
      concurrency: 2,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "job"} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${QUEUES.inventory}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
