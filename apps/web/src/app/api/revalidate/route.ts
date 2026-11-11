import { createHash, timingSafeEqual } from "node:crypto";

import { revalidateRequestSchema } from "@shelfwise/shared";
import { revalidateTag } from "next/cache";

/**
 * `POST /api/revalidate`: the API calls this after an admin write, with the cache tags
 * of everything that changed (`book:{slug}`, `author:{slug}`, `books`, …), so the cached
 * pages are rebuilt on their next request instead of waiting out `cacheLife`.
 *
 * Server-to-server only: `Authorization: Bearer <REVALIDATE_SECRET>`, the same secret
 * the API has. Without the secret configured the route refuses everything.
 */

/** Constant-time compare; hashing first makes both sides the same length. */
function sameSecret(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ message: "Revalidation isn't configured." }, { status: 503 });
  }
  const header = request.headers.get("authorization") ?? "";
  if (!sameSecret(header, `Bearer ${secret}`)) {
    return Response.json({ message: "Unauthorized." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = revalidateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ message: "Expected { tags: [...] } with known tags." }, { status: 400 });
  }

  const tags = [...new Set(parsed.data.tags)];
  // `expire: 0`: the next request renders fresh data (an admin just saved and checks the
  // page) instead of serving the stale copy once more while it rebuilds.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags });
}
