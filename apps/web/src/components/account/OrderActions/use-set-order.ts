"use client";

import type { Order } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";

import { orderKeys } from "@/lib/query-keys/account-keys";

/** Puts a changed order into its detail cache and refreshes the order list. */
export function useSetOrder(orderNumber: string) {
  const queryClient = useQueryClient();
  return (next: Order) => {
    queryClient.setQueryData(orderKeys.detail(orderNumber), next);
    void queryClient.invalidateQueries({ queryKey: orderKeys.list() });
  };
}
