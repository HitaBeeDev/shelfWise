export const BASE = "https://openlibrary.org";
/** Per attempt: a shopper is waiting. */
export const TIMEOUT_MS = 6_000;
const DEFAULT_COOL_DOWN_MS = 10_000;
/**
 * After a timeout Open Library is likely down, so requests fail at once rather than each
 * shopper waiting out three timeouts.
 */
export const TIMEOUT_COOL_DOWN_MS = 30_000;

export type FetchOutcome =
  | { kind: "ok"; body: unknown }
  | { kind: "retry"; message: string; retryAfterMs?: number; timedOut?: boolean }
  | { kind: "fatal"; message: string };

/** Open Library asks heavy clients to identify themselves, with a contact if they can. */
export const openLibraryUserAgent = (contact: string | undefined) =>
  `Shelfwise/0.1 (+https://github.com/HitaBeeDev/book-shop${contact ? `; ${contact}` : ""})`;

/** Identified, JSON, and never waiting longer than TIMEOUT_MS. */
export const openLibraryRequest = (userAgent: string): RequestInit => ({
  headers: { "User-Agent": userAgent, Accept: "application/json" },
  signal: AbortSignal.timeout(TIMEOUT_MS),
});

/** One request, classified: a 404 is an answer (null), 429 and 5xx are worth retrying. */
export async function fetchOnce(path: string, userAgent: string): Promise<FetchOutcome> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...openLibraryRequest(userAgent), redirect: "follow" });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      kind: "retry",
      message: `Open Library unreachable: ${String(error)}`,
      ...(timedOut && { retryAfterMs: TIMEOUT_COOL_DOWN_MS, timedOut }),
    };
  }
  if (res.status === 404) return { kind: "ok", body: null };
  if (res.status === 429) {
    return {
      kind: "retry",
      message: "Open Library answered 429",
      retryAfterMs: retryAfterMs(res.headers.get("retry-after")) ?? DEFAULT_COOL_DOWN_MS,
    };
  }
  if (res.status >= 500) {
    const after = retryAfterMs(res.headers.get("retry-after"));
    return {
      kind: "retry",
      message: `Open Library answered ${res.status}`,
      ...(after !== undefined && { retryAfterMs: after }),
    };
  }
  if (!res.ok) return { kind: "fatal", message: `Open Library answered ${res.status}` };
  try {
    return { kind: "ok", body: await res.json() };
  } catch {
    return { kind: "fatal", message: "Open Library sent something that isn't JSON" };
  }
}

/** Accepts seconds or an HTTP date. */
export function retryAfterMs(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1_000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}
