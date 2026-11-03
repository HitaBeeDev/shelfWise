"use client";

import {
  type AdminServerToClientEvents,
  type AdminSocketEvent,
  type AdminSocketEventName,
  adminSocketEvents,
} from "@shelfwise/shared";
import { useEffect, useEffectEvent, useState } from "react";
import { io, type Socket } from "socket.io-client";

import { refreshAccessToken } from "@/lib/auth/refresh";
import { getAccessToken } from "@/lib/auth/session-store";
import { API_ORIGIN } from "@/lib/env";

/**
 * The admin live feed: the only file that knows about Socket.IO. Today it talks to the
 * mock server's `/admin` namespace; in Phase 17 the NestJS gateway serves the same
 * namespace and events, so swapping is a change here (if any), not in the UI.
 *
 * Every payload is validated against the shared schemas; anything malformed is dropped
 * with a console warning instead of reaching the cache.
 */

export type OrderFeedStatus = "connecting" | "live" | "offline";

const EVENT_NAMES = Object.keys(adminSocketEvents) as AdminSocketEventName[];

export function useOrderFeed(
  onEvent: (event: AdminSocketEvent) => void,
  { enabled = true }: { enabled?: boolean } = {},
): { status: OrderFeedStatus } {
  const [status, setStatus] = useState<OrderFeedStatus>("connecting");
  const handle = useEffectEvent(onEvent);

  useEffect(() => {
    if (!enabled) return;
    const socket: Socket<AdminServerToClientEvents> = io(`${API_ORIGIN}/admin`, {
      // A function, so every (re)connect sends the current access token.
      auth: (cb) => cb({ token: getAccessToken() }),
      transports: ["websocket"],
    });
    let retriedAuth = false;

    socket.on("connect", () => {
      retriedAuth = false;
      setStatus("live");
    });
    socket.on("disconnect", () => setStatus(socket.active ? "connecting" : "offline"));
    socket.on("connect_error", (error) => {
      if (socket.active) {
        setStatus("connecting");
        return;
      }
      // Rejected by the server's auth check: the access token probably expired.
      // Refresh once and try again; a second rejection means this isn't an admin.
      if (!retriedAuth) {
        retriedAuth = true;
        setStatus("connecting");
        void refreshAccessToken().then((token) => {
          if (token) socket.connect();
          else setStatus("offline");
        });
        return;
      }
      console.warn("[order feed] connection refused:", error.message);
      setStatus("offline");
    });

    for (const name of EVENT_NAMES) {
      socket.on(name, (raw: unknown) => {
        const parsed = adminSocketEvents[name].safeParse(raw);
        if (!parsed.success) {
          console.warn(`[order feed] dropped malformed "${name}" event`, parsed.error.issues);
          return;
        }
        handle({ name, payload: parsed.data } as AdminSocketEvent);
      });
    }

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [enabled]);

  return { status: enabled ? status : "offline" };
}
