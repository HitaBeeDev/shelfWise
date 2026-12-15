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

import { REQUEST_ID_HEADER, requestIdOf } from "./request-id.js";

function reasonPhrase(status: number): string {
  return STATUS_CODES[status] ?? "Error";
}

/** Nest's exceptions carry `message` as a string, a string[] or nothing. */
function messageOf(body: unknown, fallback: string): string {
  const message = typeof body === "string" ? body : (body as { message?: unknown } | null)?.message;
  if (typeof message === "string" && message.length > 0) return message;
  if (Array.isArray(message) && message.length > 0) return message.map(String).join("; ");
  return fallback;
}

/**
 * Every error leaves with the contract's `apiErrorSchema` body. Anything that isn't an
 * `HttpException` is a bug: it's logged with its stack and answered as a bare 500 that
 * reveals nothing (no stack, SQL or Prisma message).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Exceptions");

  catch(exception: unknown, host: ArgumentsHost): void {
    // The events gateway handles its own WebSocket errors.
    if (host.getType() !== "http") throw exception;
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = requestIdOf(req);
    const body = this.toBody(exception, requestId);

    if (body.statusCode >= 500) {
      const detail = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${req.method} ${req.path} → ${body.statusCode}`, detail);
      // Vercel files the JSON log lines as "info"; stderr shows up as an error there.
      if (process.env.JOBS_INLINE === "true") console.error(`${req.method} ${req.path}`, detail);
    }

    // A stream failed halfway; nothing more can be sent.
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
        // Even deliberate 5xx (503 while the database is down) keep internals out of the body.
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
