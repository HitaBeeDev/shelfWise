import { Global, Logger, Module } from "@nestjs/common";

import { type Env, InvalidEnvError, parseEnv } from "./env.js";

/**
 * The validated env, injectable anywhere: `constructor(private readonly config: AppConfig)`
 * then `this.config.env.DATABASE_URL`. Modules never read process.env themselves.
 */
export class AppConfig {
  constructor(readonly env: Readonly<Env>) {}
}

let cached: AppConfig | undefined;

/** Validates process.env once; later calls return the same AppConfig. */
export function loadConfig(): AppConfig {
  cached ??= new AppConfig(Object.freeze(parseEnv(process.env)));
  return cached;
}

/**
 * For main.ts and worker.ts, before Nest starts: on a bad env, log every problem and exit
 * with code 1, so a misconfigured deploy fails at once instead of on the first request.
 */
export function loadConfigOrExit(logger = new Logger("Config")): AppConfig {
  try {
    return loadConfig();
  } catch (error) {
    if (!(error instanceof InvalidEnvError)) throw error;
    logger.error(`${error.message}\nSee apps/api/.env.example.`);
    process.exit(1);
  }
}

@Global()
@Module({
  providers: [{ provide: AppConfig, useFactory: loadConfig }],
  exports: [AppConfig],
})
export class ConfigModule {}
