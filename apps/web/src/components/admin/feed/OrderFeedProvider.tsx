"use client";

import type { AdminSocketEvent, OrderStatus, OrderSummary } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useState, useSyncExternalStore } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { formatCents } from "@/components/shop/PriceTag";
import { useToast } from "@/components/ui/Toast";
import { adminOrdersHref } from "@/lib/admin-order-params";
import { endpoint } from "@/lib/api";
import { playChime } from "@/lib/chime";
import { applyMissedOrders, applyOrderFeedEvent } from "@/lib/order-feed-cache";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { type OrderFeedStatus, useOrderFeed } from "@/lib/use-order-feed";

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

const MAX_ITEMS = 50;

interface OrderFeedValue {
  /** Only admins get a feed (the server refuses everyone else anyway). */
  enabled: boolean;
  status: OrderFeedStatus;
  items: FeedItem[];
  unread: number;
  markRead: () => void;
  sound: boolean;
  setSound: (on: boolean) => void;
}

const OrderFeedContext = createContext<OrderFeedValue | null>(null);

export function useOrderFeedPanel() {
  const ctx = useContext(OrderFeedContext);
  if (!ctx) throw new Error("useOrderFeedPanel must be used inside <OrderFeedProvider>");
  return ctx;
}

/** Newest first; an order's later events update its row instead of adding one. */
export function reduceFeed(items: FeedItem[], event: AdminSocketEvent): FeedItem[] {
  switch (event.name) {
    case "order.created": {
      const { orderId, number, totalCents, itemCount, at } = event.payload;
      if (items.some((i) => i.kind === "order" && i.orderId === orderId)) return items;
      const row: FeedItem = {
        kind: "order",
        key: `order-${orderId}`,
        orderId,
        number,
        totalCents,
        itemCount,
        status: "PENDING",
        at,
      };
      return [row, ...items].slice(0, MAX_ITEMS);
    }
    case "order.paid":
    case "order.status_changed": {
      const status = event.name === "order.paid" ? "PAID" : event.payload.to;
      return items.map((i) =>
        i.kind === "order" && i.orderId === event.payload.orderId ? { ...i, status } : i,
      );
    }
    case "stock.low": {
      const { productId, title, stock, threshold, at } = event.payload;
      const row: FeedItem = {
        kind: "stock",
        key: `stock-${productId}-${at}`,
        productId,
        title,
        stock,
        threshold,
        at,
      };
      return [row, ...items].slice(0, MAX_ITEMS);
    }
  }
}

/** Orders that changed while offline: new rows on top, known rows get their status. */
export function mergeMissedOrders(items: FeedItem[], missed: OrderSummary[]): FeedItem[] {
  const known = new Set(items.flatMap((i) => (i.kind === "order" ? [i.orderId] : [])));
  const byId = new Map(missed.map((o) => [o.id, o]));
  const updated = items.map((i) => {
    const order = i.kind === "order" ? byId.get(i.orderId) : undefined;
    return order && i.kind === "order" ? { ...i, status: order.status } : i;
  });
  const added: FeedItem[] = missed
    .filter((o) => !known.has(o.id))
    .map((o) => ({
      kind: "order",
      key: `order-${o.id}`,
      orderId: o.id,
      number: o.number,
      totalCents: o.totalCents,
      itemCount: o.itemCount,
      status: o.status,
      at: o.createdAt,
    }));
  return [...added, ...updated].slice(0, MAX_ITEMS);
}

function readSound(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.adminFeedSound) === "on";
  } catch {
    return false;
  }
}

/** The stored sound choice, kept in sync across tabs. Off on the server and by default. */
const soundListeners = new Set<() => void>();
function subscribeSound(listener: () => void) {
  soundListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    soundListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function writeSound(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEYS.adminFeedSound, on ? "on" : "off");
  } catch {
    // Storage blocked: nothing to remember it in.
  }
  for (const listener of soundListeners) listener();
}

/**
 * Runs the live feed for every admin page: patches the query cache, keeps the panel's
 * list, and announces new orders and low stock with a toast (and a chime, if on).
 */
export function OrderFeedProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const enabled = useUser().hasRole("ADMIN");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [unread, setUnread] = useState(0);
  const sound = useSyncExternalStore(subscribeSound, readSound, () => false);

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

      if (event.name === "order.created") {
        const { orderId, number, totalCents, itemCount } = event.payload;
        setUnread((n) => n + 1);
        if (sound) playChime();
        toast({
          title: "New order",
          description: `${number} · ${itemCount} ${itemCount === 1 ? "book" : "books"} · ${formatCents(totalCents)}`,
          action: {
            label: "Open",
            onClick: () => router.push(adminOrdersHref(new URLSearchParams(), { order: orderId })),
          },
        });
      } else if (event.name === "stock.low") {
        const { title, stock, threshold } = event.payload;
        setUnread((n) => n + 1);
        toast({
          title: stock === 0 ? `Sold out: ${title}` : `Low stock: ${title}`,
          description: `${stock} left (alert at ${threshold})`,
          variant: stock === 0 ? "error" : "neutral",
          action: {
            label: "Restock",
            onClick: () => router.push(routes.admin.inventory({ lowOnly: true })),
          },
        });
      }
    },
    {
      enabled,
      onReconnect: (since) => {
        endpoint("admin.orders.list", { query: { updatedSince: since, limit: 100 } })
          .then((missed) => {
            applyMissedOrders(queryClient, missed);
            setItems((current) => mergeMissedOrders(current, missed.items));
            const n = missed.pageInfo.totalItems;
            if (n > 0) {
              setUnread((u) => u + n);
              toast({
                title: "Back online",
                description: `${n} ${n === 1 ? "order" : "orders"} changed while the feed was offline. Everything is up to date again.`,
              });
            }
          })
          .catch((error: unknown) => {
            console.warn("[order feed] catch-up failed", error);
            // Can't tell what was missed: let every admin view reload once.
            void queryClient.invalidateQueries({ queryKey: adminKeys.all });
          });
      },
    },
  );

  return (
    <OrderFeedContext
      value={{ enabled, status, items, unread, markRead: () => setUnread(0), sound, setSound }}
    >
      {children}
    </OrderFeedContext>
  );
}
