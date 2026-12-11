"use client";

import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState, useSyncExternalStore } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { playChime } from "@/lib/chime";
import { applyOrderFeedEvent } from "@/lib/order-feed-cache/apply-order-feed-event";
import { useOrderFeed } from "@/lib/use-order-feed/use-order-feed";

import { OrderFeedContext } from "./OrderFeedProvider.constants";
import type { FeedItem } from "./OrderFeedProvider.types";
import { readSound } from "./read-sound";
import { reduceFeed } from "./reduce-feed";
import { subscribeSound } from "./subscribe-sound";
import { useAnnounceEvent } from "./use-announce-event";
import { useCatchUp } from "./use-catch-up";
import { writeSound } from "./write-sound";

export function OrderFeedProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const enabled = useUser().hasRole("ADMIN");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [unread, setUnread] = useState(0);
  const sound = useSyncExternalStore(subscribeSound, readSound, () => false);
  const announce = useAnnounceEvent();
  const catchUp = useCatchUp(setItems, (n) => setUnread((u) => u + n));

  const setSound = (on: boolean) => {
    writeSound(on);
    if (on) playChime(); // a preview, and it unlocks audio for later events
  };

  const { status } = useOrderFeed(
    (event) => {
      applyOrderFeedEvent(queryClient, event, (id) =>
        endpoint("admin.orders.get", { params: { id } }),
      ).catch((error: unknown) => console.warn("[order feed] cache update failed", error));
      setItems((current) => reduceFeed(current, event));
      if (announce(event, sound)) setUnread((n) => n + 1);
    },
    { enabled, onReconnect: catchUp },
  );

  return (
    <OrderFeedContext
      value={{ enabled, status, items, unread, markRead: () => setUnread(0), sound, setSound }}
    >
      {children}
    </OrderFeedContext>
  );
}
