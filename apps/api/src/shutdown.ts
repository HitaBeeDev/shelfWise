import type { INestApplicationContext, Logger } from "@nestjs/common";

/**
 * Clean exit on SIGTERM / SIGINT (deploys, Render restarts, Ctrl+C): `app.close()` runs every
 * module's shutdown hooks (HTTP server, queues, database), then the process exits.
 *
 * Not `app.enableShutdownHooks()`: after closing, it re-sends the signal to end the
 * process, which Linux ignores for PID 1 (our process, in Render's container). Anything
 * still holding the event loop open then kept it alive until the platform killed it.
 */
export function exitOnSignals(
  app: INestApplicationContext,
  logger: Logger,
  onSignal: () => void = () => undefined,
): void {
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      logger.log(`${signal}: shutting down`);
      onSignal();
      app.close().then(
        () => process.exit(0),
        (error: unknown) => {
          logger.error(error);
          process.exit(1);
        },
      );
    });
  }
}
