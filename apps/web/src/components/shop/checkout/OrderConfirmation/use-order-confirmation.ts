"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { useOrderSnapshot } from "@/lib/checkout-handoff/use-order-snapshot";
import { cartKeys, orderKeys } from "@/lib/query-keys/account-keys";

import { nextPollMs } from "./next-poll-ms";
import { IN_PROGRESS, PAID } from "./OrderConfirmation.constants";
import { snapshotFromOrder } from "./snapshot-from-order";
import { useGiveUpTimer } from "./use-give-up-timer";

export function useOrderConfirmation(orderNumber: string) {
  const queryClient = useQueryClient();
  const { status: authStatus } = useUser();
  const gaveUp = useGiveUpTimer();
  // From checkout, this tab only (hydration-safe; see useOrderSnapshot).
  const snapshot = useOrderSnapshot(orderNumber);

  const statusQuery = useQuery({
    queryKey: [...orderKeys.detail(orderNumber), "status"],
    queryFn: ({ signal }) => endpoint("orders.status", { params: { number: orderNumber }, signal }),
    refetchInterval: (query) => nextPollMs(query.state.data?.status, gaveUp),
  });

  // The owner of the order can read it in full, e.g. when the link opens in a new tab.
  const fullOrder = useQuery({
    queryKey: orderKeys.detail(orderNumber),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: orderNumber }, signal }),
    enabled: authStatus === "authenticated" && snapshot === null,
    retry: false,
  });

  const status = statusQuery.data?.status;

  // Once paid, the bought books have left the cart on the server: refresh the badge.
  useEffect(() => {
    if (status && (status === "AUTHORIZED" || PAID.includes(status))) {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    }
  }, [status, queryClient]);

  return {
    status,
    cancelReason: statusQuery.data?.cancelReason,
    statusFailed: statusQuery.isError,
    tookTooLong: gaveUp && (status === undefined || IN_PROGRESS.includes(status)),
    order: snapshot ?? (fullOrder.data ? snapshotFromOrder(fullOrder.data) : null),
    loadingOrder: fullOrder.isFetching,
    signedIn: authStatus === "authenticated",
  };
}
