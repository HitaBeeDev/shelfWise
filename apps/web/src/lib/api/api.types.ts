import type { z } from "zod";

export type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions<TSchema extends z.ZodType> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Serialized as JSON. */
  body?: unknown;
  /** Appended as a query string; `undefined`/`null`/`""` values are skipped. Arrays repeat the key. */
  query?: Record<string, QueryValue | readonly QueryValue[]>;
  /** Validates the response body. Omit for endpoints that return no content. */
  schema?: TSchema;
  /** Send the access token and refresh once on a 401. Defaults to true. */
  auth?: boolean;
  signal?: AbortSignal;
  headers?: HeadersInit;
}
