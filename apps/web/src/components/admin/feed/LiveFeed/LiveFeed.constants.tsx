"use client";

import type { OrderFeedStatus } from "@/lib/use-order-feed/order-feed.types";

export const STATUS: Record<OrderFeedStatus, { label: string; dot: string }> = {
  live: { label: "Live", dot: "bg-success" },
  connecting: { label: "Connecting…", dot: "bg-warning animate-pulse motion-reduce:animate-none" },
  offline: { label: "Offline", dot: "bg-danger" },
};
