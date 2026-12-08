import type { INestApplicationContext, Logger } from "@nestjs/common";

/**
 * Not `app.enableShutdownHooks()`: it re-sends the signal after closing, which Linux ignores
 * for PID 1 (our process in Render's container), so the process stayed alive until the
 * platform killed it.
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
