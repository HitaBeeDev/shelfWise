import { Global, Logger, Module } from "@nestjs/common";

import { type Env, InvalidEnvError, parseEnv } from "./env.js";

/**
 * Modules read the validated env through this, never process.env.
 */
export class AppConfig {
  constructor(readonly env: Readonly<Env>) {}
}

let cached: AppConfig | undefined;

/** Memoised. */
export function loadConfig(): AppConfig {
  cached ??= new AppConfig(Object.freeze(parseEnv(process.env)));
  return cached;
}

/**
 * Exits with code 1 on a bad env, so a misconfigured deploy fails at once instead of on
 * the first request.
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
