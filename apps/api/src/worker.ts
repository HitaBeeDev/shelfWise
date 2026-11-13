import { Logger } from "@nestjs/common";
import { Logger as PinoLogger } from "nestjs-pino";

import { loadConfigOrExit } from "./config/config.module.js";
import { exitOnSignals } from "./shutdown.js";
import { createWorkerContext, startProcessors, WORKER_QUEUES } from "./worker-app.js";

/**
 * The background worker's entry point (`node dist/worker.js`; locally `pnpm dev` runs it
 * next to the API). The process itself is `worker-app.ts`: the API's modules without the
 * HTTP server. Queues: `maintenance` (daily search-log and guest-cart purges) and
 * `payments` (captures, order expiry, stuck-capture alerts). The other BullMQ processors
 * (emails, stock alerts, embeddings) join there in Phase 15.
 */
async function bootstrap() {
  loadConfigOrExit(); // same env rules as the API: refuse to start on a bad env
  const app = await createWorkerContext();
  // Same structured logs as the API (src/common/logging.ts).
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Worker");
  exitOnSignals(app, logger);
  await startProcessors(app);
  logger.log(`Worker started, no HTTP; processing: ${WORKER_QUEUES.join(", ")}`);
}
await bootstrap();
