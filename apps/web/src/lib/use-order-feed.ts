"use client";

import {
  type AdminServerToClientEvents,
  type AdminSocketEvent,
  type AdminSocketEventName,
  adminSocketEvents,
} from "@shelfwise/shared";
import { useEffect, useEffectEvent, useState } from "react";
import { io, type Socket } from "socket.io-client";

import { socketAuth } from "@/lib/auth/fresh-token";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { API_ORIGIN } from "@/lib/env";

/**
 * The admin live feed: the only file that knows about Socket.IO. It talks to the API's
 * `/admin` namespace (AdminGateway), or to the mock server's in `pnpm dev:mock`.
 *
 * - Every payload is validated against the shared schemas; anything malformed is dropped.
 * - Reconnects with exponential backoff (1 s doubling to 30 s, ±50% jitter so a server
 *   restart isn't hit by every admin tab at once), and right away when the browser comes
 *   back online or the tab becomes visible again.
 * - After a reconnect, `onReconnect(since)` reports what might have been missed, so the
 *   caller can fetch it. `since` overlaps a little on purpose: applying an event twice is
 *   harmless, missing one isn't.
 */

export type OrderFeedStatus = "connecting" | "live" | "offline";

const EVENT_NAMES = Object.keys(adminSocketEvents) as AdminSocketEventName[];

export const BACKOFF = { initialMs: 1000, maxMs: 30_000, jitter: 0.5 } as const;
/** Covers clock skew between server event times and this browser's clock. */
export const CATCH_UP_OVERLAP_MS = 60_000;

/** Delay before reconnect attempt `attempt` (0-based); `random` is injectable for tests. */
export function backoffDelay(attempt: number, random = Math.random): number {
  const base = Math.min(BACKOFF.maxMs, BACKOFF.initialMs * 2 ** attempt);
  return Math.round(base * (1 - BACKOFF.jitter + random() * BACKOFF.jitter * 2));
}

/** The catch-up starting point: the last event seen, minus the overlap. */
export function catchUpSince(lastSeenMs: number): string {
  return new Date(lastSeenMs - CATCH_UP_OVERLAP_MS).toISOString();
}

interface Options {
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

/**
 * ★ The feed's connection, framework-free (the hook below runs it in an effect; tests run
 * it against a real Socket.IO server). Returns the function that closes it.
 *
 * What ends a connection, and what brings it back (docs/DEPLOYMENT.md, "The admin live
 * feed on Render"):
 * - The API went away (Render free instance asleep, a crash, a lost network): Socket.IO
 *   retries by itself with BACKOFF; a new WebSocket connection wakes a sleeping instance,
 *   so the retries outlast its cold start.
 * - The server closed it (a deploy's restart, the socket's token expired): reconnected
 *   here with the same backoff (Socket.IO doesn't retry those).
 * - Refused (expired token): refresh once, then back off.
 * - The browser comes back online or the tab becomes visible: reconnect at once.
 * After any reconnect, `onReconnect(since)` lets the caller fetch what it missed.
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
  const socket: Socket<AdminServerToClientEvents> = io(`${origin}/admin`, {
    // A function, so every (re)connect sends a fresh access token (refreshed first when
    // it has expired or is about to: the API cuts the socket when its token expires).
    auth,
    transports: ["websocket"],
    reconnection: true,
    reconnectionDelay: BACKOFF.initialMs,
    reconnectionDelayMax: BACKOFF.maxMs,
    randomizationFactor: BACKOFF.jitter,
  });

  let connectedBefore = false;
  /** Newest thing we know about, in ms: an event's `at`, or when we were last connected. */
  let lastSeen = 0;
  let retriedAuth = false;
  let manualAttempt = 0;
  let manualTimer: ReturnType<typeof setTimeout> | undefined;

  const seen = (ms: number) => {
    if (Number.isFinite(ms) && ms > lastSeen) lastSeen = ms;
  };

  /**
   * Reconnects Socket.IO doesn't schedule itself (the server closed the connection, or
   * refused us): same backoff, by hand.
   */
  const scheduleReconnect = () => {
    clearTimeout(manualTimer);
    onStatus("connecting");
    manualTimer = setTimeout(() => socket.connect(), backoffDelay(manualAttempt++));
  };

  const reconnectNow = () => {
    if (socket.connected) return;
    clearTimeout(manualTimer);
    manualAttempt = 0;
    onStatus("connecting");
    socket.connect();
  };

  socket.on("connect", () => {
    retriedAuth = false;
    manualAttempt = 0;
    onStatus("live");
    if (connectedBefore && lastSeen > 0) onReconnect(catchUpSince(lastSeen));
    connectedBefore = true;
    seen(Date.now());
  });

  socket.on("disconnect", (reason) => {
    seen(Date.now());
    if (socket.active) onStatus("connecting");
    else if (reason === "io server disconnect") scheduleReconnect();
    else onStatus("offline"); // we closed it ourselves (unmount)
  });

  socket.on("connect_error", (error) => {
    if (socket.active) {
      onStatus("connecting"); // network trouble: Socket.IO retries with backoff
      return;
    }
    // Refused by the server's auth check: the access token probably expired.
    // Refresh once and try straight away; after that, keep trying with backoff.
    if (!retriedAuth) {
      retriedAuth = true;
      onStatus("connecting");
      void refresh().then((token) => {
        if (token) socket.connect();
        else onStatus("offline"); // signed out: nothing to reconnect as
      });
      return;
    }
    console.warn("[order feed] connection refused:", error.message);
    scheduleReconnect();
  });

  for (const name of EVENT_NAMES) {
    socket.on(name, (raw: unknown) => {
      const parsed = adminSocketEvents[name].safeParse(raw);
      if (!parsed.success) {
        console.warn(`[order feed] dropped malformed "${name}" event`, parsed.error.issues);
        return;
      }
      seen(Date.parse(parsed.data.at));
      onEvent({ name, payload: parsed.data } as AdminSocketEvent);
    });
  }

  const onVisible = () => {
    if (browser?.document.visibilityState === "visible") reconnectNow();
  };
  browser?.window.addEventListener("online", reconnectNow);
  browser?.document.addEventListener("visibilitychange", onVisible);

  return () => {
    clearTimeout(manualTimer);
    browser?.window.removeEventListener("online", reconnectNow);
    browser?.document.removeEventListener("visibilitychange", onVisible);
    socket.removeAllListeners();
    socket.disconnect();
  };
}

export function useOrderFeed(
  onEvent: (event: AdminSocketEvent) => void,
  { enabled = true, onReconnect }: Options = {},
): { status: OrderFeedStatus } {
  const [status, setStatus] = useState<OrderFeedStatus>("connecting");
  const handleEvent = useEffectEvent(onEvent);
  const handleReconnect = useEffectEvent((since: string) => onReconnect?.(since));

  useEffect(() => {
    if (!enabled) return;
    return connectOrderFeed({
      onEvent: handleEvent,
      onStatus: setStatus,
      onReconnect: handleReconnect,
    });
  }, [enabled]);

  return { status: enabled ? status : "offline" };
}
