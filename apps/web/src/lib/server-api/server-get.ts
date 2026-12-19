import { buildPath, contract, type EndpointName } from "@shelfwise/shared";

import { buildUrl } from "@/lib/api/build-url";
import { ApiError } from "@/lib/api-error";
import { STANDALONE } from "@/lib/env";

import { apiHeaders } from "./api-headers";

export const HOUR = 3_600;
export const DAY = 24 * HOUR;

interface ServerGetOptions {
  clientIp?: string | null;
  shared?: { tags: string[]; seconds: number };
}

/**
 * Public catalog reads for Server Components (SEO pages). No auth and no cookies: the
 * access token lives in browser memory, so `/account` and `/admin` fetch on the client.
 *
 * Every read first awaits `atRequestTime()`, so it runs at request time and never during
 * `next build`: builds don't depend on the API being up (a sleeping Render instance can't
 * fail a deploy). The inner `"use cache"` function still caches the result, tagged
 * for on-demand revalidation by admin edits (`POST /api/revalidate`, src/app/api/revalidate).
 * Pages that call these must render them inside `<Suspense>`.
 *
 * `"use cache"` alone lives in one server instance's memory, and a serverless host starts
 * new ones all the time. `shared` also keeps the answer in Next's data cache, which every
 * instance reads, under the same tags.
 *
 * GET an endpoint by contract name and parse it. `null` on 404.
 */
export async function serverGet<T>(
  name: EndpointName,
  params: Record<string, string> = {},
  query: Record<string, string | number | boolean | undefined> = {},
  { clientIp, shared }: ServerGetOptions = {},
): Promise<T | null> {
  const def = contract[name];
  const url = buildUrl(buildPath(def.path, params), query);
  const res = STANDALONE
    ? await (await import("@/mocks/server")).serverAnswer(url)
    : await fetch(url, {
        headers: apiHeaders(clientIp),
        ...(shared && {
          cache: "force-cache",
          next: { tags: shared.tags, revalidate: shared.seconds },
        }),
      });
  if (res.status === 404) return null;
  if (!res.ok) throw await ApiError.fromResponse(res);
  const schema = def.response;
  if (typeof schema !== "object" || schema === null) return null;
  return schema.parse(await res.json()) as T;
}
