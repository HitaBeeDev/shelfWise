"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { Dispatch, SetStateAction } from "react";

import { useToast } from "@/components/ui/toast/use-toast";
import { endpoint } from "@/lib/api/endpoint";
import { applyMissedOrders } from "@/lib/order-feed-cache/apply-missed-orders";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { mergeMissedOrders } from "./merge-missed-orders";
import type { FeedItem } from "./OrderFeedProvider.types";

/** After a reconnect: fetch what changed while offline and fold it into the caches and the feed. */
export function useCatchUp(
  setItems: Dispatch<SetStateAction<FeedItem[]>>,
  addUnread: (n: number) => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();

  return (since: string) => {
    endpoint("admin.orders.list", { query: { updatedSince: since, limit: 100 } })
      .then((missed) => {
        applyMissedOrders(queryClient, missed);
        setItems((current) => mergeMissedOrders(current, missed.items));
        const n = missed.pageInfo.totalItems;
        if (n > 0) {
          addUnread(n);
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
  };
}
