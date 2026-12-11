"use client";

import type { OrderStatus } from "@shelfwise/shared";

import { type OrderFeedStatus } from "@/lib/use-order-feed/order-feed.types";

/** One row in the panel: an order (updated in place as it moves) or a stock alert. */
export type FeedItem =
  | {
      kind: "order";
      key: string;
      orderId: string;
      number: string;
      totalCents: number;
      itemCount: number;
      status: OrderStatus;
      at: string;
    }
  | {
      kind: "stock";
      key: string;
      productId: string;
      title: string;
      stock: number;
      threshold: number;
      at: string;
    };

export interface OrderFeedValue {
  /** The server refuses non-admins anyway. */
  enabled: boolean;
  status: OrderFeedStatus;
  items: FeedItem[];
  unread: number;
  markRead: () => void;
  sound: boolean;
  setSound: (on: boolean) => void;
}
