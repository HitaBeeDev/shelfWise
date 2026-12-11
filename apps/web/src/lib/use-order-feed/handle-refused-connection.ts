import type { AdminSocket, OrderFeedConnection, OrderFeedState } from "./order-feed.types";
import { scheduleManualReconnect } from "./schedule-manual-reconnect";

export function handleRefusedConnection(
  socket: AdminSocket,
  state: OrderFeedState,
  { onStatus, refresh }: Pick<Required<OrderFeedConnection>, "onStatus" | "refresh">,
  error: Error,
) {
  if (socket.active) {
    onStatus("connecting"); // network trouble: Socket.IO retries with backoff
    return;
  }
  // Refused by the server's auth check: the access token probably expired.
  // Refresh once and try straight away; after that, keep trying with backoff.
  if (!state.retriedAuth) {
    state.retriedAuth = true;
    onStatus("connecting");
    void refresh().then((token) => {
      if (token) socket.connect();
      else onStatus("offline"); // signed out: nothing to reconnect as
    });
    return;
  }
  console.warn("[order feed] connection refused:", error.message);
  scheduleManualReconnect(socket, state, onStatus);
}
