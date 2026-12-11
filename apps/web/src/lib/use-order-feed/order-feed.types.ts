import type { AdminServerToClientEvents, AdminSocketEvent } from "@shelfwise/shared";
import type { Socket } from "socket.io-client";

export type OrderFeedStatus = "connecting" | "live" | "offline";

export type AdminSocket = Socket<AdminServerToClientEvents>;

export interface OrderFeedOptions {
  enabled?: boolean;
  /** Called after every reconnect (not the first connect) with an ISO timestamp. */
  onReconnect?: (since: string) => void;
}

export interface OrderFeedConnection {
  onEvent: (event: AdminSocketEvent) => void;
  onStatus: (status: OrderFeedStatus) => void;
  /** After every reconnect (not the first connect), with the catch-up ISO timestamp. */
  onReconnect: (since: string) => void;
  /** The API's origin; the namespace is `/admin`. */
  origin?: string;
  /** Socket.IO `auth` callback (a fresh token per (re)connect). */
  auth?: (cb: (data: { token: string | null }) => void) => void;
  /** Called once when the server refuses the handshake (an expired token, usually). */
  refresh?: () => Promise<string | null>;
  /** Where "back online" / "tab visible" come from; absent outside a browser. */
  browser?: {
    window: Pick<Window, "addEventListener" | "removeEventListener">;
    document: Document;
  };
}

export interface OrderFeedState {
  connectedBefore: boolean;
  /** Newest thing we know about, in ms: an event's `at`, or when we were last connected. */
  lastSeen: number;
  retriedAuth: boolean;
  manualAttempt: number;
  manualTimer: ReturnType<typeof setTimeout> | undefined;
}
