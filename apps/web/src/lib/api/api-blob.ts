import type { z } from "zod";

import { ApiError } from "@/lib/api-error";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { getAccessToken } from "@/lib/auth/session-store";

import { ApiRequestOptions } from "./api.types";
import { send } from "./send";

/**
 * A plain <a href> can't send the access token, so binary downloads go through here.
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
