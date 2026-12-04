import { type CoverSize, openLibraryCoverUrl } from "@shelfwise/shared";

/** Per request. Open Library usually answers in well under a second. */
const TIMEOUT_MS = 3_000;
/** After a timeout or network error, Open Library counts as down for this long. */
const DOWN_FOR_MS = 60_000;

let downUntil = 0;

const unavailable = () =>
  new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });

/**
 * ★ Open Library covers from our own domain: `/api/covers/{coverId}-{S|M|L}.jpg`.
 *
 * `next/image` waits up to 7s for a remote image, and it can't be told to wait less. When
 * Open Library is down, every cover on a page took those 7s, so the page kept loading for
 * ages. This route gives up after 3s, then answers 503 at once for a minute, so covers fall
 * back to the typographic cover straight away. A cover that loads is cached for a year.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/covers/[file]">) {
  const match = /^(\d+)-([SML])\.jpg$/.exec((await params).file);
  if (!match) return new Response(null, { status: 404 });
  if (Date.now() < downUntil) return unavailable();

  let upstream: Response;
  try {
    upstream = await fetch(openLibraryCoverUrl(Number(match[1]), match[2] as CoverSize), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    downUntil = Date.now() + DOWN_FOR_MS;
    return unavailable();
  }
  if (!upstream.ok) return new Response(null, { status: upstream.status === 404 ? 404 : 502 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
