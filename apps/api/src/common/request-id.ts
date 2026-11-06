import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

import { ConsoleLogger, type INestApplication } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

/**
 * Request IDs (CHECKLIST 9). Every request gets one id, used everywhere it is reported:
 * the `x-request-id` response header, the error body's `requestId`, every log line written
 * while handling it, and (Phase 18) the Sentry event's tag. A user quoting the id from an
 * error screen leads straight to the matching log lines and error report.
 */

export const REQUEST_ID_HEADER = "x-request-id";

/** Only ids that are safe to echo and log: no spaces, newlines or giant values. */
const SAFE_REQUEST_ID = /^[\w.:-]{1,128}$/;

/**
 * The request's id: the caller's `x-request-id` if it is safe to reuse (a proxy or the
 * web app tracing one request end to end), otherwise a new UUID. Stored on the request,
 * so asking twice gives the same id.
 */
export function requestIdOf(req: Request & { requestId?: string }): string {
  if (req.requestId) return req.requestId;
  const header = req.headers[REQUEST_ID_HEADER];
  const fromCaller = typeof header === "string" && SAFE_REQUEST_ID.test(header) ? header : null;
  req.requestId = fromCaller ?? randomUUID();
  return req.requestId;
}

const context = new AsyncLocalStorage<{ requestId: string }>();

/**
 * The id of the request this code is running for, from anywhere below the middleware
 * (services, Prisma calls, the exception filter), without passing it around. `undefined`
 * outside a request: app startup, the worker's jobs.
 */
export function currentRequestId(): string | undefined {
  return context.getStore()?.requestId;
}

/** Runs `fn` as part of request `requestId`: for tests, and jobs that carry one along. */
export function withRequestId<T>(requestId: string, fn: () => T): T {
  return context.run({ requestId }, fn);
}

/**
 * Assigns the id, sends it back in `x-request-id` and runs the rest of the request inside
 * its context. Registered first in main.ts, so every response gets the header, Swagger's
 * and the body parser's errors included.
 */
export function applyRequestId(app: INestApplication): void {
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = requestIdOf(req);
    res.setHeader(REQUEST_ID_HEADER, requestId);
    withRequestId(requestId, next);
  });
}

/**
 * Nest's console logger with the current request's id after the context:
 * `[Exceptions] [req 5b3e96c9-…] GET /books → 500`. Lines outside a request look as
 * before. Replaced by nestjs-pino (next item), which takes the id from requestIdOf.
 */
export class RequestIdLogger extends ConsoleLogger {
  protected override formatContext(context: string): string {
    const requestId = currentRequestId();
    const base = super.formatContext(context);
    return requestId ? `${base}${this.colorize(`[req ${requestId}] `, "verbose")}` : base;
  }
}
