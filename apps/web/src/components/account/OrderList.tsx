"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { formatDate, ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/order-status";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

const PAGE_SIZE = 10;

/** The signed-in user's orders, newest first. */
export function OrderList({ page }: { page: number }) {
  const query = useQuery({
    queryKey: [...orderKeys.list(), page],
    queryFn: ({ signal }) => endpoint("orders.list", { query: { page, limit: PAGE_SIZE }, signal }),
    placeholderData: keepPreviousData,
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading your orders…" className="grid gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load your orders"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { items, pageInfo } = query.data;
  if (items.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="When you buy a book, it shows up here with its delivery status."
        action={
          <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
            Find a book
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6">
      <ul className="grid gap-3" aria-busy={query.isPlaceholderData}>
        {items.map((order) => (
          <li key={order.id}>
            <Link
              href={routes.accountOrder(order.number)}
              className="grid gap-2 rounded-md border border-line bg-surface p-4 transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-ring sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6"
            >
              <span className="grid gap-0.5">
                <span className="font-mono text-sm text-ink">{order.number}</span>
                <span className="text-xs text-ink-muted">
                  {formatDate(order.createdAt)} · {order.itemCount}{" "}
                  {order.itemCount === 1 ? "book" : "books"}
                </span>
              </span>
              <Badge variant={ORDER_STATUS_TONE[order.status]} className="justify-self-start">
                {ORDER_STATUS_LABEL[order.status]}
              </Badge>
              <span className="font-serif text-lg font-semibold tabular-nums sm:text-right">
                {formatCents(order.totalCents)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => routes.accountOrders(p)}
        className="justify-self-center"
      />
    </div>
  );
}
