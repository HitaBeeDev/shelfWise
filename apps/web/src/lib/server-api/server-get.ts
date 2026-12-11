import { buildPath, contract, type EndpointName } from "@shelfwise/shared";

import { buildUrl } from "@/lib/api/build-url";
import { ApiError } from "@/lib/api-error";

import { apiHeaders } from "./api-headers";

/**
 * Public catalog reads for Server Components (SEO pages). No auth and no cookies: the
 * access token lives in browser memory, so `/account` and `/admin` fetch on the client.
 *
 * Every read first awaits `connection()`, so it runs at request time and never during
 * `next build`: builds don't depend on the API being up (a sleeping Render instance can't
 * fail a Vercel deploy). The inner `"use cache"` function still caches the result, tagged
 * for on-demand revalidation by admin edits (`POST /api/revalidate`, src/app/api/revalidate).
 * Pages that call these must render them inside `<Suspense>`.
 *
 * GET an endpoint by contract name and parse it. `null` on 404.
 */
export async function serverGet<T>(
  name: EndpointName,
  params: Record<string, string> = {},
  query: Record<string, string | number | boolean | undefined> = {},
  clientIp?: string | null,
): Promise<T | null> {
  const def = contract[name];
  const res = await fetch(buildUrl(buildPath(def.path, params), query), {
    headers: apiHeaders(clientIp),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw await ApiError.fromResponse(res);
  const schema = def.response;
  if (typeof schema !== "object" || schema === null) return null;
  return schema.parse(await res.json()) as T;
}
