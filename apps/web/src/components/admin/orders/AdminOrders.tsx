"use client";

import { orderStatusSchema } from "@shelfwise/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { adminOrdersHref, readAdminOrdersView } from "@/lib/admin-order-params";
import { endpoint } from "@/lib/api";
import { ADMIN_ORDER_STATUS_LABEL, formatDateTime, ORDER_STATUS_TONE } from "@/lib/order-status";
import { adminKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

import { OrderDrawer } from "./OrderDrawer";

type Changes = Parameters<typeof adminOrdersHref>[1];

function useOrdersUrl() {
  const router = useRouter();
  const searchParams = useSearchParams();
  return {
    view: readAdminOrdersView(searchParams),
    hrefFor: (changes: Changes) => adminOrdersHref(searchParams, changes),
    set: (changes: Changes) =>
      router.replace(adminOrdersHref(searchParams, changes), { scroll: false }),
  };
}

const fieldLabel = "text-xs font-semibold tracking-wider text-ink-muted uppercase";

function Filters() {
  const { view, set } = useOrdersUrl();
  const { status, from, to, q } = view.query;
  const [text, setText] = useState(q ?? "");
  const ids = { q: useId(), status: useId(), from: useId(), to: useId() };

  // Debounced search: the URL (and the request) follow the input 300 ms after typing stops.
  useEffect(() => {
    const next = text.trim();
    if (next === (q ?? "")) return;
    const timer = setTimeout(() => set({ q: next || undefined }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `set` is rebuilt every render
  }, [text, q]);

  const filtered = Boolean(status || from || to || q);

  return (
    <div
      role="search"
      aria-label="Filter orders"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_12rem_10rem_10rem_auto] lg:items-end"
    >
      <div className="grid gap-1.5">
        <label htmlFor={ids.q} className={fieldLabel}>
          Search
        </label>
        <Input
          id={ids.q}
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Order number or email"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={ids.status} className={fieldLabel}>
          Status
        </label>
        <Select
          id={ids.status}
          value={status ?? ""}
          onChange={(e) => set({ status: e.target.value || undefined })}
        >
          <option value="">All statuses</option>
          {orderStatusSchema.options.map((s) => (
            <option key={s} value={s}>
              {ADMIN_ORDER_STATUS_LABEL[s]}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={ids.from} className={fieldLabel}>
          From
        </label>
        <Input
          id={ids.from}
          type="date"
          value={from ?? ""}
          max={to}
          onChange={(e) => set({ from: e.target.value || undefined })}
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={ids.to} className={fieldLabel}>
          To
        </label>
        <Input
          id={ids.to}
          type="date"
          value={to ?? ""}
          min={from}
          onChange={(e) => set({ to: e.target.value || undefined })}
        />
      </div>
      <Button
        variant="ghost"
        disabled={!filtered}
        onClick={() => {
          setText("");
          set({ status: undefined, from: undefined, to: undefined, q: undefined });
        }}
        className="justify-self-start"
      >
        Clear filters
      </Button>
    </div>
  );
}

function OrdersTable() {
  const { view, set, hrefFor } = useOrdersUrl();
  const query = useQuery({
    queryKey: adminKeys.orders(view.query),
    queryFn: ({ signal }) => endpoint("admin.orders.list", { query: view.query, signal }),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading orders…" className="grid gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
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
  if (items.length === 0) {
    return (
      <EmptyState
        title={status || from || to || q ? "No orders match these filters" : "No orders yet"}
        description={
          status || from || to || q
            ? "Try another status or date range, or search for part of the number or email."
            : "Orders show up here as soon as a customer checks out."
        }
      />
    );
  }

  const open = (id: string) => set({ order: id });

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "order" : "orders"}
      </p>
      <div
        className={cn(
          "overflow-x-auto rounded-md border border-line bg-surface transition-opacity",
          query.isPlaceholderData && "opacity-60",
        )}
        aria-busy={query.isPlaceholderData}
      >
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Orders, newest first. Open an order to see details.</caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Order
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Placed
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Customer
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Books
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Total
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((order) => (
              <tr
                key={order.id}
                onClick={() => open(order.id)}
                className={cn(
                  "cursor-pointer hover:bg-surface-sunken",
                  view.orderId === order.id && "bg-surface-sunken",
                )}
              >
                <th scope="row" className="px-4 py-3 font-normal">
                  {/* The real control for keyboard and screen readers; the row click is a shortcut. */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      open(order.id);
                    }}
                    aria-haspopup="dialog"
                    className="rounded-sm font-mono text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {order.number}
                  </button>
                </th>
                <td className="px-4 py-3 whitespace-nowrap text-ink-muted tabular-nums">
                  {formatDateTime(order.createdAt)}
                </td>
                <td className="max-w-56 truncate px-4 py-3" title={order.email}>
                  {order.email}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{order.itemCount}</td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {formatCents(order.totalCents)}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={ORDER_STATUS_TONE[order.status]}>
                    {ADMIN_ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => hrefFor({ page: String(p) })}
        className="justify-self-center"
      />
    </div>
  );
}

/** Every order: filters and search in the URL, a table, and a drawer with status actions. */
export function AdminOrders() {
  const { view, set } = useOrdersUrl();
  return (
    <div className="grid gap-6">
      <Filters />
      <OrdersTable />
      <OrderDrawer orderId={view.orderId} onClose={() => set({ order: undefined })} />
    </div>
  );
}
