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
 * The admin live feed: the only file that knows about Socket.IO. Today it talks to the
 * mock server's `/admin` namespace; in Phase 17 the NestJS gateway serves the same
 * namespace and events, so swapping is a change here (if any), not in the UI.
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

export function useOrderFeed(
  onEvent: (event: AdminSocketEvent) => void,
  { enabled = true, onReconnect }: Options = {},
): { status: OrderFeedStatus } {
  const [status, setStatus] = useState<OrderFeedStatus>("connecting");
  const handleEvent = useEffectEvent(onEvent);
  const handleReconnect = useEffectEvent((since: string) => onReconnect?.(since));

  useEffect(() => {
    if (!enabled) return;
    const socket: Socket<AdminServerToClientEvents> = io(`${API_ORIGIN}/admin`, {
      // A function, so every (re)connect sends a fresh access token (refreshed first when
      // it has expired or is about to: the API cuts the socket when its token expires).
      auth: socketAuth,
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
      setStatus("connecting");
      manualTimer = setTimeout(() => socket.connect(), backoffDelay(manualAttempt++));
    };

    const reconnectNow = () => {
      if (socket.connected) return;
      clearTimeout(manualTimer);
      manualAttempt = 0;
      setStatus("connecting");
      socket.connect();
    };

    socket.on("connect", () => {
      retriedAuth = false;
      manualAttempt = 0;
      setStatus("live");
      if (connectedBefore && lastSeen > 0) handleReconnect(catchUpSince(lastSeen));
      connectedBefore = true;
      seen(Date.now());
    });

    socket.on("disconnect", (reason) => {
      seen(Date.now());
      if (socket.active) setStatus("connecting");
      else if (reason === "io server disconnect") scheduleReconnect();
      else setStatus("offline"); // we closed it ourselves (unmount)
    });

    socket.on("connect_error", (error) => {
      if (socket.active) {
        setStatus("connecting"); // network trouble: Socket.IO retries with backoff
        return;
      }
      // Refused by the server's auth check: the access token probably expired.
      // Refresh once and try straight away; after that, keep trying with backoff.
      if (!retriedAuth) {
        retriedAuth = true;
        setStatus("connecting");
        void refreshAccessToken().then((token) => {
          if (token) socket.connect();
          else setStatus("offline"); // signed out: nothing to reconnect as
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
        handleEvent({ name, payload: parsed.data } as AdminSocketEvent);
      });
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") reconnectNow();
    };
    window.addEventListener("online", reconnectNow);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(manualTimer);
      window.removeEventListener("online", reconnectNow);
      document.removeEventListener("visibilitychange", onVisible);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [enabled]);

  return { status: enabled ? status : "offline" };
}
