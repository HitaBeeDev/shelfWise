import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Logger as PinoLogger } from "nestjs-pino";

import { AppModule } from "./app.module.js";
import { loadConfigOrExit } from "./config/config.module.js";
import { exitOnSignals } from "./shutdown.js";

/**
 * The background worker: the API's modules without the HTTP server (`node dist/worker.js`).
 * For now a skeleton that boots and waits; the BullMQ processors (emails, stock alerts,
 * embeddings) are registered here later (CHECKLIST: separate worker process).
 */
async function bootstrap() {
  loadConfigOrExit(); // same env rules as the API: refuse to start on a bad env
  // Same structured logs as the API (src/common/logging.ts).
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Worker");
  // Nothing keeps the event loop busy until queues exist; this does, until shutdown.
  const idle = setInterval(() => undefined, 60_000);

  exitOnSignals(app, logger, () => clearInterval(idle));
  logger.log("Worker started (no queues yet); waiting for jobs");
}
await bootstrap();
