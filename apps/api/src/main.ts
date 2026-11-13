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

/** `postgresql://user:secret@host:5432/db` → `host:5432/db`: where, never the password. */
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
  // A missing or invalid env var stops here, before anything listens (CHECKLIST 9).
  const { env } = loadConfigOrExit();
  // Startup lines wait until pino takes over (src/common/logging.ts), then go out as JSON
  // like everything else.
  // rawBody: the Stripe webhook verifies its signature over the exact bytes Stripe sent
  // (req.rawBody); every other route still gets parsed JSON (CHECKLIST 14.2).
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(PinoLogger));
  const logger = new Logger("Bootstrap");
  // Stop cleanly on SIGTERM (every deploy, Render restarts): finish open requests and run
  // the modules' shutdown hooks (database, queues) instead of being killed after 10 s.
  // Request ids, Helmet, the /api/v1 prefix, CORS and Swagger (src/app.setup.ts).
  configureApp(app, env);
  // Bull Board at /admin/queues, only when its login is configured (src/queues/queue-board.ts).
  const board = mountQueueBoard(app, env);
  exitOnSignals(app, logger, () => void board?.close());
  await app.listen(env.PORT);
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
