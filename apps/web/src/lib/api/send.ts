import type { z } from "zod";

import { ApiError } from "@/lib/api-error";

import { ApiRequestOptions } from "./api.types";
import { apiFetch } from "./api-fetch";
import { buildUrl } from "./build-url";

export async function send(
  path: string,
  options: ApiRequestOptions<z.ZodType>,
  token: string | null,
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    return await apiFetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      // The guest-cart cookie travels with every request.
      credentials: "include",
      signal: options.signal,
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw ApiError.network(cause);
  }
}
