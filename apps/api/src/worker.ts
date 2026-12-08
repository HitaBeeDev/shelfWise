import { Logger } from "@nestjs/common";
import { Logger as PinoLogger } from "nestjs-pino";

import { loadConfigOrExit } from "./config/config.module.js";
import { exitOnSignals } from "./shutdown.js";
import { createWorkerContext, startProcessors, WORKER_QUEUES } from "./worker-app.js";

/**
 * Worker entry point (`node dist/worker.js`); the process itself is worker-app.ts.
 */
async function bootstrap() {
  loadConfigOrExit();
  const app = await createWorkerContext();
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Worker");
  exitOnSignals(app, logger);
  await startProcessors(app);
  logger.log(`Worker started, no HTTP; processing: ${WORKER_QUEUES.join(", ")}`);
}
await bootstrap();
