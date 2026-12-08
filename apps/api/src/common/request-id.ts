import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

/**
 * One id per request, in the `x-request-id` header, the error body and every log line, so
 * an id quoted from an error screen leads straight to the logs.
 */

export const REQUEST_ID_HEADER = "x-request-id";

const SAFE_REQUEST_ID = /^[\w.:-]{1,128}$/;

/**
 * Reuses the caller's `x-request-id` when it's safe to echo, so a request can be traced end
 * to end; otherwise a new UUID.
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
 * Available anywhere below the middleware without passing it around. Undefined outside a
 * request (startup, worker jobs).
 */
export function currentRequestId(): string | undefined {
  return context.getStore()?.requestId;
}

export function withRequestId<T>(requestId: string, fn: () => T): T {
  return context.run({ requestId }, fn);
}

/**
 * Registered first, so every response gets the header, including body-parser errors.
 */
export function applyRequestId(app: INestApplication): void {
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = requestIdOf(req);
    res.setHeader(REQUEST_ID_HEADER, requestId);
    withRequestId(requestId, next);
  });
}
