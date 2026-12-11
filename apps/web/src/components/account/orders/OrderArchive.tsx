"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { hasOrderFilters } from "@/lib/order-filters/has-order-filters";
import { type OrderFilters } from "@/lib/order-filters/order-filters.types";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { PAGE_SIZE } from "./archive.constants";
import { ArchiveSkeleton } from "./ArchiveSkeleton";
import { NothingOnRecord } from "./NothingOnRecord";
import { ArchiveResults } from "./results/ArchiveResults";
import { ArchiveToolbar } from "./toolbar/ArchiveToolbar";
import { useAllOrders } from "./use-all-orders";

/**
 * No orders at all and nothing matching the filters are deliberately different states:
 * the first has nothing to filter, the second keeps the toolbar. Filters live in the URL.
 */
export function OrderArchive({ page, filters }: { page: number; filters: OrderFilters }) {
  const t = useT();
  const all = useAllOrders();
  const filtered = hasOrderFilters(filters) || page > 1;
  const query = useQuery({
    queryKey: [...orderKeys.list(), page, filters],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page, limit: PAGE_SIZE, ...filters }, signal }),
    placeholderData: keepPreviousData,
    enabled: filtered,
  });
  const result = filtered ? query : all;

  if (all.isPending || (filtered && query.isPending)) return <ArchiveSkeleton />;
  if (all.isError || result.isError) {
    return (
      <div className="pt-6">
        <ErrorState
          error={all.error ?? result.error}
          title={t("orderList.error")}
          onRetry={() => {
            void all.refetch();
            if (filtered) void query.refetch();
          }}
        />
      </div>
    );
  }
  if (all.data.pageInfo.totalItems === 0) return <NothingOnRecord />;

  return (
    <div className="grid gap-4 pt-4 lg:pt-5">
      <ArchiveToolbar filters={filters} total={all.data.pageInfo.totalItems} />
      {result.data ? (
        <ArchiveResults
          data={result.data}
          filters={filters}
          dim={filtered && query.isPlaceholderData}
        />
      ) : null}
    </div>
  );
}
