import { catchUpSince } from "./catch-up-since";
import type { OrderFeedConnection } from "./order-feed.types";

export const POLL_EVERY_MS = 60_000;

/**
 * The feed without Socket.IO (API_PROXIED: the proxy can't hold a socket): every minute,
 * while the tab is visible, it asks for the orders that changed since the last ask, through the same catch-up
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
    // A forgotten admin tab must not keep the API busy; the next visible tick catches up.
    if (globalThis.document?.hidden) return;
    const asked = now();
    onReconnect(catchUpSince(since));
    since = asked;
  }, POLL_EVERY_MS);
  return () => {
    clearInterval(timer);
    onStatus("offline");
  };
}
