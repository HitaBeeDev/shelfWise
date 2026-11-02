import { type ApiErrorBody, apiErrorSchema } from "@shelfwise/shared";

/**
 * Thrown by the API client for every failed request.
 * `statusCode` 0 means the request never got a response (offline, CORS, API asleep).
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly error: string;
  readonly details: unknown;
  readonly requestId: string | undefined;

  constructor(body: Omit<ApiErrorBody, "requestId"> & { requestId?: string }) {
    super(body.message);
    this.name = "ApiError";
    this.statusCode = body.statusCode;
    this.error = body.error;
    this.details = body.details;
    this.requestId = body.requestId;
  }

  get isNetworkError() {
    return this.statusCode === 0;
  }

  get isClientError() {
    return this.statusCode >= 400 && this.statusCode < 500;
  }

  /** Builds an ApiError from a failed response, even when the body isn't the agreed shape. */
  static async fromResponse(res: Response): Promise<ApiError> {
    const json: unknown = await res.json().catch(() => null);
    const parsed = apiErrorSchema.safeParse(json);
    if (parsed.success) return new ApiError(parsed.data);
    return new ApiError({
      statusCode: res.status,
      error: res.statusText || "Error",
      message: `Request failed with status ${res.status}`,
      requestId: res.headers.get("x-request-id") ?? undefined,
    });
  }

  static network(cause: unknown): ApiError {
    const err = new ApiError({
      statusCode: 0,
      error: "NetworkError",
      message: "Could not reach the server. Check your connection and try again.",
    });
    err.cause = cause;
    return err;
  }
}
