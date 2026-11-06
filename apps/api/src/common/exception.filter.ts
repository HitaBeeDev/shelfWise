import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";

import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { ApiErrorBody } from "@shelfwise/shared";
import type { Request, Response } from "express";

export const REQUEST_ID_HEADER = "x-request-id";

/** Only ids that are safe to echo and log: no spaces, newlines or giant values. */
const SAFE_REQUEST_ID = /^[\w.:-]{1,128}$/;

/**
 * The request's id: the caller's `x-request-id` if it is safe to reuse (a proxy or the
 * web app tracing one request end to end), otherwise a new UUID. Stored on the request,
 * so asking twice gives the same id. The request-ID middleware (next item) will call this
 * for every request; until then the filter calls it for the ones that fail.
 */
export function requestIdOf(req: Request & { requestId?: string }): string {
  if (req.requestId) return req.requestId;
  const header = req.headers[REQUEST_ID_HEADER];
  const fromCaller = typeof header === "string" && SAFE_REQUEST_ID.test(header) ? header : null;
  req.requestId = fromCaller ?? randomUUID();
  return req.requestId;
}

/** "Bad Request", "Not Found", … for any status; "Error" for one Node doesn't name. */
function reasonPhrase(status: number): string {
  return STATUS_CODES[status] ?? "Error";
}

/** Nest's built-in exceptions carry `message` as a string, a string[] or nothing. */
function messageOf(body: unknown, fallback: string): string {
  const message = typeof body === "string" ? body : (body as { message?: unknown } | null)?.message;
  if (typeof message === "string" && message.length > 0) return message;
  if (Array.isArray(message) && message.length > 0) return message.map(String).join("; ");
  return fallback;
}

/**
 * Every error the API answers has the contract's `apiErrorSchema` body (CHECKLIST 9):
 * `{ statusCode, error, message, details?, requestId }`, so the web app handles errors in
 * one place (`ApiError`). The same id goes in the `x-request-id` response header and in
 * the log line, so a user's report can be matched to the server log.
 *
 * - `HttpException` (ours and Nest's: 404 for an unknown route, 400 for malformed JSON,
 *   413 for an oversized body): its status and message; `details` only when the exception
 *   set it (RequestValidationException's field errors).
 * - Anything else is a bug: logged with its stack, answered as a plain 500 that says
 *   nothing about the cause (no stack, no SQL, no Prisma message).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Exceptions");

  catch(exception: unknown, host: ArgumentsHost): void {
    // HTTP only. WebSocket errors (events gateway) get their own handling.
    if (host.getType() !== "http") throw exception;
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = requestIdOf(req);
    const body = this.toBody(exception, requestId);

    if (body.statusCode >= 500) {
      this.logger.error(
        `${req.method} ${req.path} → ${body.statusCode} [${requestId}]`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    // Headers already out (a stream failed halfway): nothing can be sent, end the response.
    if (res.headersSent) {
      res.end();
      return;
    }
    res.setHeader(REQUEST_ID_HEADER, requestId);
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown, requestId: string): ApiErrorBody {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();
      const details = (response as { details?: unknown } | null)?.details;
      return {
        statusCode,
        error: reasonPhrase(statusCode),
        // A 5xx we threw on purpose (503 while the database is down) still shouldn't put
        // internals in front of users; its message is in the log.
        message:
          statusCode >= 500
            ? "Something went wrong on our side. Please try again."
            : messageOf(response, reasonPhrase(statusCode)),
        ...(details === undefined ? {} : { details }),
        requestId,
      };
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: reasonPhrase(HttpStatus.INTERNAL_SERVER_ERROR),
      message: "Something went wrong on our side. Please try again.",
      requestId,
    };
  }
}
