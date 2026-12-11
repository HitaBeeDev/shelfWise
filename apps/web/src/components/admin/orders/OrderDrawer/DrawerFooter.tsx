"use client";

import { useQuery } from "@tanstack/react-query";

import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { StatusActions } from "./StatusActions";

export function DrawerFooter({ orderId }: { orderId: string }) {
  // Same cache entry as the body: no second request.
  const query = useQuery({
    queryKey: adminKeys.order(orderId),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: orderId }, signal }),
  });
  return query.data ? <StatusActions key={query.data.status} order={query.data} /> : null;
}
