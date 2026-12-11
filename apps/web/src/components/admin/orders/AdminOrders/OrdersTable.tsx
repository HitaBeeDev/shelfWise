"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";

import { ColumnHeader } from "../../table/ColumnHeader";
import { TableFrame } from "../../table/TableFrame";
import { TableLoading } from "../../table/TableLoading";
import { OrderRow } from "./OrderRow";
import { useOrdersUrl } from "./use-orders-url";

export function OrdersTable() {
  const { view, set, hrefFor } = useOrdersUrl();
  const query = useQuery({
    queryKey: adminKeys.orders(view.query),
    queryFn: ({ signal }) => endpoint("admin.orders.list", { query: view.query, signal }),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) return <TableLoading label="Loading orders…" rowClassName="h-12 w-full" />;
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load orders"
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { items, pageInfo } = query.data;
  const { status, from, to, q } = view.query;
  const filtered = Boolean(status || from || to || q);
  if (items.length === 0) {
    return (
      <EmptyState
        title={filtered ? "No orders match these filters" : "No orders yet"}
        description={
          filtered
            ? "Try another status or date range, or search for part of the number or email."
            : "Orders show up here as soon as a customer checks out."
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "order" : "orders"}
      </p>
      <TableFrame dimmed={query.isPlaceholderData}>
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Orders, newest first. Open an order to see details.</caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <ColumnHeader>Order</ColumnHeader>
              <ColumnHeader>Placed</ColumnHeader>
              <ColumnHeader>Customer</ColumnHeader>
              <ColumnHeader numeric>Books</ColumnHeader>
              <ColumnHeader numeric>Total</ColumnHeader>
              <ColumnHeader>Status</ColumnHeader>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                selected={view.orderId === order.id}
                onOpen={() => set({ order: order.id })}
              />
            ))}
          </tbody>
        </table>
      </TableFrame>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => hrefFor({ page: String(p) })}
        className="justify-self-center"
      />
    </div>
  );
}
