import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Logger as PinoLogger } from "nestjs-pino";

import { AppModule } from "./app.module.js";
import { loadConfigOrExit } from "./config/config.module.js";
import { PaymentJobs } from "./modules/payments/payment.jobs.js";
import { MaintenanceJobs } from "./queues/maintenance.jobs.js";
import { exitOnSignals } from "./shutdown.js";

/**
 * The background worker: the API's modules without the HTTP server (`node dist/worker.js`).
 * Runs the `maintenance` queue (daily search-log and guest-cart purges) and the
 * `payments` queue (capturing authorised payments, expiring abandoned orders every 15 min). The other BullMQ processors
 * (emails, stock alerts, embeddings) join here in Phase 15.
 */
async function bootstrap() {
  loadConfigOrExit(); // same env rules as the API: refuse to start on a bad env
  // Same structured logs as the API (src/common/logging.ts).
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Worker");
  // BullMQ's blocking Redis connection keeps the process alive; app.close() on a signal
  // closes the worker and queue (MaintenanceJobs.onModuleDestroy).
  await app.get(MaintenanceJobs).start();
  await app.get(PaymentJobs).start();

  exitOnSignals(app, logger);
  logger.log("Worker started; waiting for jobs");
}
await bootstrap();
