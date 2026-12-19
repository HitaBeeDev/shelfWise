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
import { type Sweep, SweepScheduler } from "./queues/sweeps.js";

/**
 * The API's modules as an application context with no HTTP server. Only the worker runs
 * BullMQ processors; the API only queues jobs (process-split.spec.ts). Kept apart from
 * worker.ts so the e2e test boots exactly what production boots.
 */
export function createWorkerContext(): Promise<INestApplicationContext> {
  return NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
}

/** `maintenance` has no jobs; its purges run as sweeps. */
export const WORKER_QUEUES = [
  PAYMENTS_QUEUE,
  QUEUES.email,
  QUEUES.inventory,
  QUEUES.embeddings,
] as const;

/**
 * Removes job schedulers from before SweepScheduler. Left in Redis, they'd keep a worker
 * polling every 10 s and eat the Upstash quota. Idempotent.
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
 * BullMQ's blocking connections keep the process alive; `app.close()` stops them.
 */
export async function startProcessors(app: INestApplicationContext): Promise<void> {
  await removeLegacySchedulers(app.get(AppConfig).env.REDIS_URL);
  app.get(PaymentJobs).start();
  app.get(EmailJobs).start();
  app.get(InventoryJobs).start();
  app.get(EmbeddingJobs).start();
  app.get(SweepScheduler).start(allSweeps(app));
}

/** Every repeatable sweep; also run by the API itself with JOBS_INLINE (inline-worker.ts). */
export function allSweeps(app: INestApplicationContext): Sweep[] {
  return [
    ...app.get(PaymentJobs).sweeps(),
    ...app.get(InventoryJobs).sweeps(),
    ...app.get(MaintenanceJobs).sweeps(),
    // The simulated carrier's "webhook".
    ...app.get(CarrierService).sweeps(),
  ];
}
