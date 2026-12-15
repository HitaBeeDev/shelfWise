import { catchUpSince } from "./catch-up-since";
import type { OrderFeedConnection } from "./order-feed.types";

export const POLL_EVERY_MS = 15_000;

/**
 * The feed without Socket.IO (API_EMBEDDED: a serverless API can't hold a socket): every
 * 15 s it asks for the orders that changed since the last ask, through the same catch-up
 * a reconnect uses. Stock alerts only come live over the socket; the inventory page's
 * low-stock filter shows them.
 */
export function pollOrderFeed(
  { onStatus, onReconnect }: Pick<OrderFeedConnection, "onStatus" | "onReconnect">,
  now: () => number = Date.now,
): () => void {
  let since = now();
  onStatus("live");
  const timer = setInterval(() => {
    const asked = now();
    onReconnect(catchUpSince(since));
    since = asked;
  }, POLL_EVERY_MS);
  return () => {
    clearInterval(timer);
    onStatus("offline");
  };
}
