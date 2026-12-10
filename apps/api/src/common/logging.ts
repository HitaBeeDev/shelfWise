import type { IncomingMessage, ServerResponse } from "node:http";

import { Module } from "@nestjs/common";
import { API_PREFIX } from "@shelfwise/shared";
import type { Request } from "express";
import { LoggerModule } from "nestjs-pino";
import type { Options } from "pino-http";

import { AppConfig } from "../config/config.module.js";
import type { Env } from "../config/env.js";
import { REDACT_PATHS } from "./log-redaction.js";
import { requestIdOf } from "./request-id.js";

/** Health checks run every few seconds; a failed one still logs through Terminus. */
const QUIET_PATHS = new Set([`${API_PREFIX}/health`, `${API_PREFIX}/health/ready`]);

function pathOf(url: string | undefined): string {
  // `/api/v1/` and `/api/v1` are the same route to Nest.
  return (url ?? "").split("?")[0]!.replace(/(.)\/$/, "$1") || "/";
}

export function defaultLogLevel(env: Pick<Env, "NODE_ENV" | "LOG_LEVEL">): string {
  if (env.LOG_LEVEL) return env.LOG_LEVEL;
  if (env.NODE_ENV === "development") return "debug";
  if (env.NODE_ENV === "test") return "silent";
  return "info";
}

export function pinoHttpOptions(env: Pick<Env, "NODE_ENV" | "LOG_LEVEL">): Options {
  return {
    level: defaultLogLevel(env),
    genReqId: (req) => requestIdOf(req as Request),
    quietReqLogger: true,
    customAttributeKeys: { reqId: "reqId" },
    // Omit query strings, headers and bodies to keep personal data out of request logs.
    serializers: {
      req: (req: IncomingMessage & { originalUrl?: string }) => ({
        method: req.method,
        path: pathOf(req.originalUrl ?? req.url),
      }),
      res: (res: ServerResponse) => ({ statusCode: res.statusCode }),
    },
    redact: { paths: REDACT_PATHS, censor: "[redacted]" },
    autoLogging: {
      ignore: (req) => req.method === "GET" && QUIET_PATHS.has(pathOf(req.url)),
    },
    customLogLevel: (_req, res, error) =>
      error || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
    // pino-pretty is a dev dependency only.
    transport:
      env.NODE_ENV === "development"
        ? {
            target: "pino-pretty",
            options: { singleLine: true, ignore: "pid,hostname", translateTime: "SYS:HH:MM:ss" },
          }
        : undefined,
  };
}

/**
 * Existing `new Logger("Context")` calls go through pino once main.ts and worker.ts call
 * `app.useLogger`.
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ pinoHttp: pinoHttpOptions(config.env) }),
    }),
  ],
})
export class LoggingModule {}
