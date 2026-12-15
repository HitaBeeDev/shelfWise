"use client";

import type { AdminSocketEvent } from "@shelfwise/shared";
import { useEffect, useEffectEvent, useState } from "react";

import { API_EMBEDDED } from "@/lib/env";

import { connectOrderFeed } from "./connect-order-feed";
import type { OrderFeedOptions, OrderFeedStatus } from "./order-feed.types";
import { pollOrderFeed } from "./poll-order-feed";

export function useOrderFeed(
  onEvent: (event: AdminSocketEvent) => void,
  { enabled = true, onReconnect }: OrderFeedOptions = {},
): { status: OrderFeedStatus } {
  const [status, setStatus] = useState<OrderFeedStatus>("connecting");
  const handleEvent = useEffectEvent(onEvent);
  const handleReconnect = useEffectEvent((since: string) => onReconnect?.(since));

  useEffect(() => {
    if (!enabled) return;
    if (API_EMBEDDED) return pollOrderFeed({ onStatus: setStatus, onReconnect: handleReconnect });
    return connectOrderFeed({
      onEvent: handleEvent,
      onStatus: setStatus,
      onReconnect: handleReconnect,
    });
  }, [enabled]);

  return { status: enabled ? status : "offline" };
}
