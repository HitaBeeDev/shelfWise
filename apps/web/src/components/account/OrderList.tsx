"use client";

import { type OrderListResponse, orderStatusSchema } from "@shelfwise/shared";
import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { Link, useFormat, useLocalizedRouter, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { hasOrderFilters, type OrderFilters, orderListHref } from "@/lib/order-filters";
import { ORDER_STATUS_TONE } from "@/lib/order-status";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { useDebounced } from "@/lib/use-debounced";

const PAGE_SIZE = 10;

/**
 * The signed-in user's orders, newest first, with search (book title or order number),
 * status and date filters in the URL (CHECKLIST 25.9).
 */
export function OrderList({ page, filters }: { page: number; filters: OrderFilters }) {
  const query = useQuery({
    queryKey: [...orderKeys.list(), page, filters],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page, limit: PAGE_SIZE, ...filters }, signal }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="grid gap-6">
      <OrderFilterBar filters={filters} />
      <Results query={query} filters={filters} />
    </div>
  );
}

function Results({
  query,
  filters,
}: {
  query: UseQueryResult<OrderListResponse>;
  filters: OrderFilters;
}) {
  const t = useT();
  const format = useFormat();
  if (query.isPending) {
    return (
      <SkeletonGroup label={t("orderList.loading")} className="grid gap-3">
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
        title={t("orderList.error")}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { items, pageInfo } = query.data;
  if (items.length === 0 && hasOrderFilters(filters)) {
    return (
      <EmptyState
        title={t("orderList.noMatch")}
        description={t("orderList.noMatchHint")}
        action={
          <Link href={orderListHref({})} className={buttonClasses({ variant: "secondary" })}>
            {t("orderList.clear")}
          </Link>
        }
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        title={t("orderList.empty")}
        description={t("orderList.emptyHint")}
        action={
          <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
            {t("orderList.find")}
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
                  {format.date(order.createdAt)} ·{" "}
                  {t(order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
                    count: order.itemCount,
                  })}
                </span>
              </span>
              <Badge variant={ORDER_STATUS_TONE[order.status]} className="justify-self-start">
                {t(`orderStatus.${order.status}`)}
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
        hrefForPage={(p) => orderListHref(filters, p)}
        className="justify-self-center"
      />
    </div>
  );
}

const STATUSES = orderStatusSchema.options;

/** Search, status and dates; every change goes to the URL (page 1). */
function OrderFilterBar({ filters }: { filters: OrderFilters }) {
  const router = useLocalizedRouter();
  const t = useT();
  const id = useId();
  const [q, setQ] = useState(filters.q ?? "");
  const debounced = useDebounced(q.trim(), 350);
  const go = (next: OrderFilters) => router.replace(orderListHref(next), { scroll: false });

  useEffect(() => {
    if (debounced !== (filters.q ?? "")) go({ ...filters, q: debounced || undefined });
    // Only the typed text drives this; the other filters come from the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const select =
    "h-10 rounded-sm border border-line-strong bg-surface px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-ring";
  return (
    <form
      role="search"
      aria-label={t("orderList.filter")}
      onSubmit={(e) => {
        e.preventDefault();
        go({ ...filters, q: q.trim() || undefined });
      }}
      className="grid gap-3 rounded-md border border-line bg-surface p-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
    >
      <label className="grid gap-1 text-sm" htmlFor={`${id}-q`}>
        <span className="font-medium">{t("orderList.search")}</span>
        <Input
          id={`${id}-q`}
          type="search"
          value={q}
          placeholder={t("orderList.searchPlaceholder")}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <label className="grid gap-1 text-sm" htmlFor={`${id}-status`}>
        <span className="font-medium">{t("orderList.status")}</span>
        <select
          id={`${id}-status`}
          className={select}
          value={filters.status ?? ""}
          onChange={(e) =>
            go({ ...filters, status: (e.target.value || undefined) as OrderFilters["status"] })
          }
        >
          <option value="">{t("orderList.any")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`orderStatus.${s}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm" htmlFor={`${id}-from`}>
        <span className="font-medium">{t("orderList.from")}</span>
        <Input
          id={`${id}-from`}
          type="date"
          value={filters.from ?? ""}
          onChange={(e) => go({ ...filters, from: e.target.value || undefined })}
        />
      </label>
      <label className="grid gap-1 text-sm" htmlFor={`${id}-to`}>
        <span className="font-medium">{t("orderList.to")}</span>
        <Input
          id={`${id}-to`}
          type="date"
          value={filters.to ?? ""}
          onChange={(e) => go({ ...filters, to: e.target.value || undefined })}
        />
      </label>
      {hasOrderFilters(filters) && (
        <Button
          variant="link"
          size="sm"
          className="justify-self-start sm:col-span-4"
          onClick={() => {
            setQ("");
            go({});
          }}
        >
          {t("orderList.clear")}
        </Button>
      )}
    </form>
  );
}
