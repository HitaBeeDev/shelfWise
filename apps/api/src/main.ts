import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { API_PREFIX } from "@shelfwise/shared";
import { Logger as PinoLogger } from "nestjs-pino";

import { AppModule } from "./app.module.js";
import { configureApp } from "./app.setup.js";
import { DOCS_PATH } from "./common/swagger.js";
import { loadConfigOrExit } from "./config/config.module.js";
import { mountQueueBoard, QUEUE_BOARD_PATH } from "./queues/queue-board.js";
import { exitOnSignals } from "./shutdown.js";

/** `postgresql://user:secret@host:5432/db` → `host:5432/db`, never the password. */
function describe(url: string | undefined): string {
  if (!url) return "not configured";
  try {
    const { host, pathname } = new URL(url);
    return `${host}${pathname === "/" ? "" : pathname}`;
  } catch {
    return "invalid URL";
  }
}

async function bootstrap() {
  const { env } = loadConfigOrExit();
  // bufferLogs holds startup lines until pino takes over. rawBody: the Stripe webhook
  // verifies its signature over the exact bytes Stripe sent.
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Bootstrap");
  configureApp(app, env);
  const board = mountQueueBoard(app, env);
  exitOnSignals(app, logger, () => void board?.close());
  await app.listen(env.PORT);
  // Loaded only here: with a separate worker, the API never touches a processor.
  if (env.JOBS_INLINE) (await import("./inline-worker.js")).startInlineWorker(app);
  logger.log(`API on http://localhost:${env.PORT}${API_PREFIX} (${env.NODE_ENV})`);
  logger.log(`Docs on http://localhost:${env.PORT}/${DOCS_PATH}`);
  logger.log(
    board
      ? `Queue board on http://localhost:${env.PORT}${QUEUE_BOARD_PATH} (Basic auth)`
      : "Queue board off (set BULL_BOARD_USER and BULL_BOARD_PASSWORD)",
  );
  logger.log(
    `Postgres ${describe(env.DATABASE_URL)} · Redis ${describe(env.REDIS_URL)} · ` +
      `SMTP ${env.SMTP_HOST}:${env.SMTP_PORT} · CORS ${env.WEB_ORIGIN.join(", ")}`,
  );
}
await bootstrap();
