import { CATCH_UP_OVERLAP_MS } from "./order-feed.constants";

/** The catch-up starting point: the last event seen, minus the overlap. */
export function catchUpSince(lastSeenMs: number): string {
  return new Date(lastSeenMs - CATCH_UP_OVERLAP_MS).toISOString();
}
