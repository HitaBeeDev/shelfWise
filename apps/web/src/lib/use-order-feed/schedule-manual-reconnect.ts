import { backoffDelay } from "./backoff-delay";
import type { AdminSocket, OrderFeedConnection, OrderFeedState } from "./order-feed.types";

/**
 * Reconnects Socket.IO doesn't schedule itself (the server closed the connection, or
 * refused us): same backoff, by hand.
 */
export function scheduleManualReconnect(
  socket: AdminSocket,
  state: OrderFeedState,
  onStatus: OrderFeedConnection["onStatus"],
) {
  clearTimeout(state.manualTimer);
  onStatus("connecting");
  state.manualTimer = setTimeout(() => socket.connect(), backoffDelay(state.manualAttempt++));
}
