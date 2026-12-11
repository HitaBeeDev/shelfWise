"use client";

import { useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { OrderBody } from "./OrderBody";

export function DrawerContent({ orderId }: { orderId: string }) {
  const query = useQuery({
    queryKey: adminKeys.order(orderId),
    queryFn: ({ signal }) => endpoint("admin.orders.get", { params: { id: orderId }, signal }),
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading the order…" className="grid gap-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title={
          query.error instanceof ApiError && query.error.statusCode === 404
            ? "Order not found"
            : "Couldn't load this order"
        }
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <OrderBody order={query.data} />;
}
