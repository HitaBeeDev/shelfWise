import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module.js";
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
  const app = await NestFactory.create(AppModule);
  const logger = new Logger("Bootstrap");
  // Stop cleanly on SIGTERM (every deploy, `docker stop`): finish open requests and run
  // the modules' shutdown hooks (database, queues) instead of being killed after 10 s.
  exitOnSignals(app, logger);
  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  logger.log(`API on http://localhost:${port}`);
  logger.log(
    `Postgres ${describe(process.env.DATABASE_URL)} · Redis ${describe(process.env.REDIS_URL)} · ` +
      `SMTP ${process.env.SMTP_HOST ? `${process.env.SMTP_HOST}:${process.env.SMTP_PORT}` : "not configured"}`,
  );
}
await bootstrap();
