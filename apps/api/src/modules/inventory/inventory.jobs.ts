import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, Queue, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../../config/config.module.js";
import {
  CHECK_STOCK_JOB,
  type CheckStockJob,
  SWEEP_LOW_STOCK_EVERY,
  SWEEP_LOW_STOCK_JOB,
} from "../../queues/inventory.queue.js";
import { QUEUE_DEFAULTS, QUEUES, workerConnection } from "../../queues/queues.js";
import { BackInStockService } from "./back-in-stock.service.js";
import { type LowStockAlert, LowStockService } from "./low-stock.service.js";

/**
 * The `inventory` queue's processor (CHECKLIST 15), worker process only: stock checks
 * after stock changes, and the hourly low-stock sweep it schedules here.
 */
@Injectable()
export class InventoryJobs implements OnModuleDestroy {
  private readonly log = new Logger("InventoryJobs");
  private worker: Worker<Partial<CheckStockJob>> | undefined;
  private scheduler: Queue | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly lowStock: LowStockService,
    private readonly backInStock: BackInStockService,
  ) {}

  /**
   * Runs one job by name (the worker calls it; tests too). A stock change can mean both a
   * low-stock alert (stock went down) and back-in-stock notices (stock went up); the
   * sweep is the backstop for both.
   */
  async run(
    job: Pick<Job<Partial<CheckStockJob>>, "name" | "data">,
  ): Promise<{ alerts: LowStockAlert[]; notices: number }> {
    if (job.name === SWEEP_LOW_STOCK_JOB) {
      return { alerts: await this.lowStock.sweep(), notices: await this.backInStock.sweep() };
    }
    if (job.name === CHECK_STOCK_JOB && job.data.productIds) {
      const ids = job.data.productIds;
      return {
        alerts: await this.lowStock.check(ids),
        notices: await this.backInStock.notify(ids),
      };
    }
    throw new UnrecoverableError(`Unknown inventory job: ${job.name}`);
  }

  async start(): Promise<void> {
    const connection = workerConnection(this.config.env.REDIS_URL);
    this.scheduler = new Queue(QUEUES.inventory, { connection });
    // Idempotent: every worker start updates the one schedule. A failed run is the next run.
    await this.scheduler.upsertJobScheduler(
      SWEEP_LOW_STOCK_JOB,
      { pattern: SWEEP_LOW_STOCK_EVERY },
      {
        name: SWEEP_LOW_STOCK_JOB,
        opts: {
          ...QUEUE_DEFAULTS.inventory,
          attempts: 1,
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );
    this.worker = new Worker<Partial<CheckStockJob>>(QUEUES.inventory, (job) => this.run(job), {
      connection,
      concurrency: 2,
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `${job?.name ?? "job"} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${QUEUES.inventory}; scheduled: ${SWEEP_LOW_STOCK_JOB}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.scheduler?.close();
  }
}
