import type { IncomingMessage, ServerResponse } from "node:http";

import { Module } from "@nestjs/common";
import { API_PREFIX } from "@shelfwise/shared";
import type { Request } from "express";
import { LoggerModule } from "nestjs-pino";
import type { Options } from "pino-http";

import { AppConfig } from "../config/config.module.js";
import type { Env } from "../config/env.js";
import { requestIdOf } from "./request-id.js";

/*
 * JSON lines in production, pretty lines locally. Every line written during a request
 * carries its `reqId`, the same id as the `x-request-id` header.
 *
 * The privacy policy promises logs hold no personal data, so a request is logged as
 * method, path and status only: no query string, headers, IP or body. The redact list is
 * the safety net for objects code logs on purpose.
 */

const SENSITIVE_KEYS = [
  "email",
  "name",
  "fullName",
  "password",
  "passwordHash",
  "currentPassword",
  "newPassword",
  "token",
  "accessToken",
  "refreshToken",
  "idToken",
  "authorization",
  "cookie",
  "set-cookie",
  "shippingAddress",
  "billingAddress",
  "deliveryPoint",
  "deliveryNote",
  "postNumber",
  "address",
  "phone",
  "ip",
];

/** Top level and up to two levels down. */
export const REDACT_PATHS = SENSITIVE_KEYS.flatMap((key) => {
  const k = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `["${key}"]`;
  const dot = k.startsWith("[") ? "" : ".";
  return [k, `*${dot}${k}`, `*.*${dot}${k}`];
});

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
    // See the privacy note above.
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
