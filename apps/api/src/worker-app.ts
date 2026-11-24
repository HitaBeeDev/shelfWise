import type { INestApplicationContext } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Queue } from "bullmq";

import { AppModule } from "./app.module.js";
import { AppConfig } from "./config/config.module.js";
import { EmbeddingJobs } from "./embeddings/embedding.jobs.js";
import { EmailJobs } from "./mail/email.jobs.js";
import { InventoryJobs } from "./modules/inventory/inventory.jobs.js";
import { CarrierService } from "./modules/orders/after-sales/carrier.service.js";
import { PaymentJobs } from "./modules/payments/payment.jobs.js";
import { MaintenanceJobs } from "./queues/maintenance.jobs.js";
import { PAYMENTS_QUEUE } from "./queues/payments.queue.js";
import { LEGACY_SCHEDULERS, QUEUES, workerConnection } from "./queues/queues.js";
import { SweepScheduler } from "./queues/sweeps.js";

/**
 * ★ The worker process (CHECKLIST 15): the API's modules (same AppModule, same services,
 * same database and Redis clients) as an **application context**: no HTTP server, no
 * port, nothing to route. Only this process runs the BullMQ processors; the API only
 * queues jobs (`process-split.spec.ts` keeps it that way).
 *
 * Split from `worker.ts` (the entry point: env check, logger, signals) so the e2e test
 * boots exactly what production boots.
 */
export function createWorkerContext(): Promise<INestApplicationContext> {
  return NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
}

/** Every queue the worker processes (`maintenance` has no jobs: its purges are sweeps). */
export const WORKER_QUEUES = [
  PAYMENTS_QUEUE,
  QUEUES.email,
  QUEUES.inventory,
  QUEUES.embeddings,
] as const;

/**
 * Removes the BullMQ job schedulers the sweeps used before SweepScheduler, with their
 * delayed next run: left in Redis they'd keep a worker polling every 10 s (Upstash quota).
 * Idempotent: nothing to remove after the first start.
 */
export async function removeLegacySchedulers(redisUrl: string): Promise<number> {
  let removed = 0;
  for (const [name, scheduler] of LEGACY_SCHEDULERS) {
    const queue = new Queue(name, { connection: workerConnection(redisUrl) });
    try {
      if (await queue.removeJobScheduler(scheduler)) removed++;
    } finally {
      await queue.close();
    }
  }
  return removed;
}

/**
 * Starts every processor and the sweeps' timers. BullMQ's blocking Redis connections keep
 * the process alive; `app.close()` stops them and the timers (onModuleDestroy).
 */
export async function startProcessors(app: INestApplicationContext): Promise<void> {
  await removeLegacySchedulers(app.get(AppConfig).env.REDIS_URL);
  app.get(PaymentJobs).start();
  app.get(EmailJobs).start();
  app.get(InventoryJobs).start();
  app.get(EmbeddingJobs).start();
  app.get(SweepScheduler).start([
    ...app.get(PaymentJobs).sweeps(),
    ...app.get(InventoryJobs).sweeps(),
    ...app.get(MaintenanceJobs).sweeps(),
    // The simulated carrier's "webhook" (CHECKLIST 25.9).
    ...app.get(CarrierService).sweeps(),
  ]);
}
