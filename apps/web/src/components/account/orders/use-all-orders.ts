"use client";

import { useQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { PAGE_SIZE } from "./archive.constants";

/** Also gives the total order count. */
export function useAllOrders() {
  return useQuery({
    queryKey: [...orderKeys.list(), 1, {}],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page: 1, limit: PAGE_SIZE }, signal }),
  });
}
