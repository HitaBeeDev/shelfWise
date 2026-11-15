import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { describeError } from "../redis/redis.service.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";

export const CHECK_STOCK_JOB = "check-stock";
/**
 * ★ Repeatable backstop (CHECKLIST 15): every product whose alert state doesn't match its
 * stock gets checked, so a check lost after a commit (Redis down) is caught within the hour.
 */
export const SWEEP_LOW_STOCK_JOB = "sweep-low-stock";
export const SWEEP_LOW_STOCK_EVERY = "20 * * * *";

export interface CheckStockJob {
  productIds: string[];
}

/**
 * Producer side of the `inventory` queue: after a write changed books' stock (a sale's
 * reservation, a restock, an admin edit), check them against their low-stock threshold
 * (LowStockService, worker). No job id: the check itself is idempotent, so a duplicate
 * costs one query. Never throws: the stock write is committed already, and the hourly
 * sweep catches a check that couldn't be queued.
 */
@Injectable()
export class InventoryQueue implements OnModuleDestroy {
  private readonly log = new Logger("InventoryQueue");
  private queue: Queue<CheckStockJob> | undefined;

  constructor(private readonly config: AppConfig) {}

  private get bull(): Queue<CheckStockJob> {
    this.queue ??= new Queue<CheckStockJob>(QUEUES.inventory, {
      connection: producerConnection(this.config.env.REDIS_URL),
      defaultJobOptions: QUEUE_DEFAULTS.inventory,
    });
    return this.queue;
  }

  async enqueueStockCheck(productIds: Iterable<string>): Promise<void> {
    const ids = [...new Set(productIds)].sort();
    if (ids.length === 0) return;
    try {
      await addWhenReachable(this.bull, () => this.bull.add(CHECK_STOCK_JOB, { productIds: ids }));
    } catch (error) {
      this.log.warn(
        `Stock check not queued for ${ids.join(", ")}: ${describeError(error as Error)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
