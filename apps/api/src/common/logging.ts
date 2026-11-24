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
 * Structured logging (CHECKLIST 9): one JSON object per line in production (Render's log
 * stream, searchable by `reqId`), pretty lines locally. Every line written while handling
 * a request, from any `new Logger(...)`, carries that request's `reqId`, the same id as
 * the `x-request-id` header and the error body's `requestId`.
 *
 * No PII (Datenschutzerklärung: logs keep no personal data): a request is logged as
 * method, path and status only. Not the query string (search text, emails in links), not
 * headers (Authorization, cookies, user agent), not the IP address, never a body. The
 * redact list below is the safety net for objects code logs on purpose.
 */

/** Field names that hold personal data or secrets, wherever they appear in a log object. */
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

/** Top level and up to two levels down: `{ email }`, `{ user: { email } }`, `{ a: { b: { email } } }`. */
export const REDACT_PATHS = SENSITIVE_KEYS.flatMap((key) => {
  const k = /^[A-Za-z_$][\w$]*$/.test(key) ? key : `["${key}"]`;
  const dot = k.startsWith("[") ? "" : ".";
  return [k, `*${dot}${k}`, `*.*${dot}${k}`];
});

/** Noise: Render and uptime checks call these every few seconds. A failed check still logs (Terminus). */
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

/** pino-http's options for this env. Exported for the tests, which log into a buffer. */
export function pinoHttpOptions(env: Pick<Env, "NODE_ENV" | "LOG_LEVEL">): Options {
  return {
    level: defaultLogLevel(env),
    // The id the request-ID middleware already gave the request, not a second one.
    genReqId: (req) => requestIdOf(req as Request),
    // Lines the code writes during a request carry `reqId` only, not the whole `req`;
    // the "request completed" line has method, path and status.
    quietReqLogger: true,
    customAttributeKeys: { reqId: "reqId" },
    // Only what's needed to find a request again; see the PII note above.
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
    // A failed request is worth more attention than a served one.
    customLogLevel: (_req, res, error) =>
      error || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
    // Readable lines locally; JSON everywhere else (pino-pretty is a dev dependency only).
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
 * Pino as Nest's logger for the API and the worker. main.ts / worker.ts switch Nest over
 * with `app.useLogger(app.get(Logger))`, so existing `new Logger("Context")` calls log
 * through it unchanged.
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
