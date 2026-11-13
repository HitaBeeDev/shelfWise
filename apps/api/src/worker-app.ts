import type { INestApplicationContext } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module.js";
import { EmbeddingJobs } from "./embeddings/embedding.jobs.js";
import { EmailJobs } from "./mail/email.jobs.js";
import { InventoryJobs } from "./modules/inventory/inventory.jobs.js";
import { PaymentJobs } from "./modules/payments/payment.jobs.js";
import { MAINTENANCE_QUEUE, MaintenanceJobs } from "./queues/maintenance.jobs.js";
import { PAYMENTS_QUEUE } from "./queues/payments.queue.js";
import { QUEUES } from "./queues/queues.js";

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

/** Every queue the worker processes. The other Phase 15 queues join here. */
export const WORKER_QUEUES = [
  MAINTENANCE_QUEUE,
  PAYMENTS_QUEUE,
  QUEUES.email,
  QUEUES.inventory,
  QUEUES.embeddings,
] as const;

/**
 * Registers the repeatable jobs and starts every processor. BullMQ's blocking Redis
 * connections keep the process alive; `app.close()` stops them (onModuleDestroy).
 */
export async function startProcessors(app: INestApplicationContext): Promise<void> {
  await app.get(MaintenanceJobs).start();
  await app.get(PaymentJobs).start();
  app.get(EmailJobs).start();
  await app.get(InventoryJobs).start();
  app.get(EmbeddingJobs).start();
}
