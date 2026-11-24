import {
  buildPath,
  type Contract,
  contract,
  type EndpointBody,
  type EndpointDef,
  type EndpointName,
  type EndpointQuery,
  type EndpointResponse,
  type PathParams,
} from "@shelfwise/shared";
import type { z } from "zod";

import { ApiError } from "@/lib/api-error";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { getAccessToken } from "@/lib/auth/session-store";
import { API_BASE_URL } from "@/lib/env";

type QueryValue = string | number | boolean | null | undefined;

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

/**
 * Typed fetch wrapper for the browser (client components, TanStack Query).
 *
 * - base URL + `/api/v1` prefix
 * - `Authorization: Bearer <access token>` from memory
 * - on 401: one single-flight refresh, then one retry
 * - every failure becomes an `ApiError` with the shared error shape
 * - responses are parsed with the shared Zod schema, so a contract drift fails loudly
 */
export async function api<TSchema extends z.ZodType = z.ZodUnknown>(
  path: string,
  options: ApiRequestOptions<TSchema> = {},
): Promise<z.infer<TSchema>> {
  const { auth = true } = options;

  let res = await send(path, options, auth ? getAccessToken() : null);

  if (res.status === 401 && auth) {
    const token = await refreshAccessToken();
    if (token) res = await send(path, options, token);
  }

  if (!res.ok) throw await ApiError.fromResponse(res);
  if (res.status === 204 || !options.schema) return undefined as z.infer<TSchema>;

  const json: unknown = await res.json();
  const parsed = options.schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError({
      statusCode: res.status,
      error: "InvalidResponse",
      message: `Response from ${path} does not match the API contract`,
      details: parsed.error.issues,
      requestId: res.headers.get("x-request-id") ?? undefined,
    });
  }
  return parsed.data;
}

/**
 * A binary response (the invoice PDF, CHECKLIST 25.8) with the same auth, refresh and
 * error handling as `api()`. A plain <a href> can't send the access token, so the page
 * downloads the file this way and hands it to the browser.
 */
export async function apiBlob(
  path: string,
  options: Pick<ApiRequestOptions<z.ZodType>, "query" | "signal"> = {},
): Promise<Blob> {
  let res = await send(path, options, getAccessToken());
  if (res.status === 401) {
    const token = await refreshAccessToken();
    if (token) res = await send(path, options, token);
  }
  if (!res.ok) throw await ApiError.fromResponse(res);
  return res.blob();
}

async function send(
  path: string,
  options: ApiRequestOptions<z.ZodType>,
  token: string | null,
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      // The guest-cart cookie travels with every request (Phase 13).
      credentials: "include",
      signal: options.signal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw ApiError.network(cause);
  }
}

export function buildUrl(path: string, query?: ApiRequestOptions<z.ZodType>["query"]): string {
  const url = new URL(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`);
  for (const [key, raw] of Object.entries(query ?? {})) {
    const values = Array.isArray(raw) ? raw : [raw];
    for (const value of values) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.append(key, String(value));
    }
  }
  return url.toString();
}

type EndpointOptions<N extends EndpointName> = {
  signal?: AbortSignal;
} & (keyof PathParams<Contract[N]["path"]> extends never
  ? { params?: undefined }
  : { params: PathParams<Contract[N]["path"]> }) &
  ([EndpointQuery<N>] extends [never] ? { query?: undefined } : { query?: EndpointQuery<N> }) &
  ([EndpointBody<N>] extends [never] ? { body?: undefined } : { body: EndpointBody<N> });

/**
 * Calls an endpoint by its contract name, so method, path, request and response types all
 * come from `@shelfwise/shared`: `endpoint("books.get", { params: { slug } })`.
 * Code can only call routes that exist in the contract.
 */
export function endpoint<N extends EndpointName>(
  name: N,
  // The options argument is optional only when nothing in it is required.
  ...[options]: Record<never, never> extends EndpointOptions<N>
    ? [EndpointOptions<N>?]
    : [EndpointOptions<N>]
): Promise<EndpointResponse<N>> {
  const def: EndpointDef = contract[name];
  const { params, query, body, signal } = (options ?? {}) as {
    params?: Record<string, string>;
    query?: ApiRequestOptions<z.ZodType>["query"];
    body?: unknown;
    signal?: AbortSignal;
  };
  return api(buildPath(def.path, params ?? {}), {
    method: def.method,
    query,
    body,
    signal,
    schema: typeof def.response === "object" && def.response !== null ? def.response : undefined,
    auth: def.auth !== "public",
  }) as Promise<EndpointResponse<N>>;
}
