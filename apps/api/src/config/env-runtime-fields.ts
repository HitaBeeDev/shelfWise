import { z } from "zod";

import { optional, port, postgresUrl, required, urlWithProtocol } from "./env-values.js";

export const runtimeFields = {
  NODE_ENV: optional(z.enum(["development", "test", "production"])).default("development"),
  PORT: optional(port).default(4000),
  /** Defaults to `debug` in development, `silent` in tests, `info` otherwise. */
  LOG_LEVEL: optional(z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])),

  /** Pooled connection (Neon's pooled string in production). */
  DATABASE_URL: required(postgresUrl),
  /** Migrations only (prisma.config.ts). */
  DIRECT_DATABASE_URL: optional(postgresUrl),
  REDIS_URL: required(urlWithProtocol(["redis:", "rediss:"], "redis://localhost:6379")),
};
