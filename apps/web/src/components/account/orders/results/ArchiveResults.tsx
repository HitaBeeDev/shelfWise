"use client";

import type { OrderListResponse } from "@shelfwise/shared";

import { Pagination } from "@/components/ui/Pagination";
import { type OrderFilters } from "@/lib/order-filters/order-filters.types";
import { orderListHref } from "@/lib/order-filters/order-list-href";
import { cn } from "@/lib/utils";

import { groupByMonth } from "../data/group-by-month";
import { MonthSection } from "./MonthSection";
import { NoMatch } from "./NoMatch";

export function ArchiveResults({
  data,
  filters,
  dim,
}: {
  data: OrderListResponse;
  filters: OrderFilters;
  dim: boolean;
}) {
  const { items, pageInfo } = data;
  if (items.length === 0) return <NoMatch />;

  return (
    <div className="grid gap-6">
      <div
        // A new set of rows for each answer (filters or page), so it fades in once.
        key={`${JSON.stringify(filters)}:${pageInfo.page}`}
        data-wl-in=""
        aria-busy={dim || undefined}
        className={cn("grid gap-6 transition-opacity duration-150", dim && "opacity-50")}
      >
        {groupByMonth(items).map(({ month, orders }) => (
          <MonthSection key={month} month={month} orders={orders} />
        ))}
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => orderListHref(filters, p)}
        className="justify-self-center"
      />
    </div>
  );
}
