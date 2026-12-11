import type { AdminSocket, OrderFeedConnection, OrderFeedState } from "./order-feed.types";

export function reconnectNow(
  socket: AdminSocket,
  state: OrderFeedState,
  onStatus: OrderFeedConnection["onStatus"],
) {
  if (socket.connected) return;
  clearTimeout(state.manualTimer);
  state.manualAttempt = 0;
  onStatus("connecting");
  socket.connect();
}
