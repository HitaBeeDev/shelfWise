import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module.js";
import { applyRequestId, RequestIdLogger } from "./common/request-id.js";
import { applySecurityHeaders } from "./common/security.js";
import { DOCS_PATH, setupSwagger } from "./common/swagger.js";
import { loadConfigOrExit } from "./config/config.module.js";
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
  // Every log line written while handling a request carries its id (src/common/request-id.ts).
  const app = await NestFactory.create(AppModule, { logger: new RequestIdLogger() });
  const logger = new Logger("Bootstrap");
  // Stop cleanly on SIGTERM (every deploy, `docker stop`): finish open requests and run
  // the modules' shutdown hooks (database, queues) instead of being killed after 10 s.
  exitOnSignals(app, logger);
  // Headers first: Swagger registers its routes on the spot, and Express runs handlers in
  // the order they were added.
  applyRequestId(app);
  applySecurityHeaders(app);
  setupSwagger(app);
  await app.listen(env.PORT);
  logger.log(`API on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  logger.log(`Docs on http://localhost:${env.PORT}/${DOCS_PATH}`);
  logger.log(
    `Postgres ${describe(env.DATABASE_URL)} · Redis ${describe(env.REDIS_URL)} · ` +
      `SMTP ${env.SMTP_HOST}:${env.SMTP_PORT}`,
  );
}
await bootstrap();
