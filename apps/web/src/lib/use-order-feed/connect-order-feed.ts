import { io } from "socket.io-client";

import { socketAuth } from "@/lib/auth/fresh-token/socket-auth";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { API_ORIGIN } from "@/lib/env";

import { catchUpSince } from "./catch-up-since";
import { forwardAdminEvents } from "./forward-admin-events";
import { handleRefusedConnection } from "./handle-refused-connection";
import { listenForReconnectTriggers } from "./listen-for-reconnect-triggers";
import { markSeen } from "./mark-seen";
import { BACKOFF } from "./order-feed.constants";
import type { AdminSocket, OrderFeedConnection, OrderFeedState } from "./order-feed.types";
import { reconnectNow } from "./reconnect-now";
import { scheduleManualReconnect } from "./schedule-manual-reconnect";

/**
 * The only file that opens the Socket.IO connection. Framework-free so tests can run it
 * against a real Socket.IO server. Socket.IO doesn't retry connections the server closed, so
 * those are reconnected here with the same backoff (docs/DEPLOYMENT.md, "The admin live feed
 * on Render").
 */
export function connectOrderFeed({
  onEvent,
  onStatus,
  onReconnect,
  origin = API_ORIGIN,
  auth = socketAuth,
  refresh = refreshAccessToken,
  browser = typeof window === "undefined" ? undefined : { window, document },
}: OrderFeedConnection): () => void {
  const socket: AdminSocket = io(`${origin}/admin`, {
    // A function, so every (re)connect sends a fresh access token (refreshed first when
    // it has expired or is about to: the API cuts the socket when its token expires).
    auth,
    transports: ["websocket"],
    reconnection: true,
    reconnectionDelay: BACKOFF.initialMs,
    reconnectionDelayMax: BACKOFF.maxMs,
    randomizationFactor: BACKOFF.jitter,
  });
  const state: OrderFeedState = {
    connectedBefore: false,
    lastSeen: 0,
    retriedAuth: false,
    manualAttempt: 0,
    manualTimer: undefined,
  };

  socket.on("connect", () => {
    state.retriedAuth = false;
    state.manualAttempt = 0;
    onStatus("live");
    if (state.connectedBefore && state.lastSeen > 0) onReconnect(catchUpSince(state.lastSeen));
    state.connectedBefore = true;
    markSeen(state, Date.now());
  });

  socket.on("disconnect", (reason) => {
    markSeen(state, Date.now());
    if (socket.active) onStatus("connecting");
    else if (reason === "io server disconnect") scheduleManualReconnect(socket, state, onStatus);
    else onStatus("offline"); // we closed it ourselves (unmount)
  });

  socket.on("connect_error", (error) =>
    handleRefusedConnection(socket, state, { onStatus, refresh }, error),
  );

  forwardAdminEvents(socket, state, onEvent);
  const stopListening = listenForReconnectTriggers(browser, () =>
    reconnectNow(socket, state, onStatus),
  );

  return () => {
    clearTimeout(state.manualTimer);
    stopListening();
    socket.removeAllListeners();
    socket.disconnect();
  };
}
