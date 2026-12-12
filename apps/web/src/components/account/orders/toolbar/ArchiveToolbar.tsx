"use client";

import { useId } from "react";

import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { hasOrderFilters } from "@/lib/order-filters/has-order-filters";
import { type OrderFilters } from "@/lib/order-filters/order-filters.types";
import { orderListHref } from "@/lib/order-filters/order-list-href";

import { DateRange } from "./DateRange";
import { OrderSearchField } from "./OrderSearchField";
import { StatusSelect } from "./StatusSelect";
import { useOrderSearch } from "./useOrderSearch";

export function ArchiveToolbar({ filters, total }: { filters: OrderFilters; total: number }) {
  const router = useLocalizedRouter();
  const t = useT();
  const id = useId();
  const go = (next: OrderFilters) => router.replace(orderListHref(next), { scroll: false });
  const { q, setQ } = useOrderSearch(filters, go);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
          {t("archive.history")}{" "}
          <span className="font-normal text-ink-muted tabular-nums">· {total}</span>
        </h2>
        <p className="text-xs text-ink-muted">{t("archive.demo")}</p>
      </div>
      <form
        role="search"
        aria-label={t("orderList.filter")}
        onSubmit={(e) => {
          e.preventDefault();
          go({ ...filters, q: q.trim() || undefined });
        }}
        className="relative flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-ink py-2"
      >
        <OrderSearchField id={`${id}-q`} value={q} onChange={setQ} />
        <StatusSelect
          id={`${id}-status`}
          value={filters.status}
          onChange={(status) => go({ ...filters, status })}
        />
        <DateRange
          from={filters.from}
          to={filters.to}
          onChange={(from, to) => go({ ...filters, from, to })}
        />
        {hasOrderFilters(filters) && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              go({});
            }}
            className="h-9 text-sm font-medium text-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t("orderList.clear")}
          </button>
        )}
      </form>
    </div>
  );
}
