import type { z } from "zod";

import { ApiError } from "@/lib/api-error";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { getAccessToken } from "@/lib/auth/session-store";

import { ApiRequestOptions } from "./api.types";
import { send } from "./send";

/**
 * On a 401: one single-flight refresh, then one retry. Responses are parsed with the shared
 * Zod schema, so contract drift fails loudly.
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
