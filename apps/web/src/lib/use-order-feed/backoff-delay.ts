import { BACKOFF } from "./order-feed.constants";

/** Delay before reconnect attempt `attempt` (0-based); `random` is injectable for tests. */
export function backoffDelay(attempt: number, random = Math.random): number {
  const base = Math.min(BACKOFF.maxMs, BACKOFF.initialMs * 2 ** attempt);
  return Math.round(base * (1 - BACKOFF.jitter + random() * BACKOFF.jitter * 2));
}
