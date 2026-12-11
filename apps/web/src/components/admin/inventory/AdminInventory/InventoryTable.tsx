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
import { StockRow } from "./StockRow";
import { useInventoryUrl } from "./use-inventory-url";

export function InventoryTable() {
  const { query, href } = useInventoryUrl();
  const inventory = useQuery({
    queryKey: adminKeys.inventory(query),
    queryFn: ({ signal }) => endpoint("admin.inventory.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (inventory.isPending)
    return <TableLoading label="Loading stock levels…" rowClassName="h-14 w-full" />;
  if (inventory.isError) {
    return (
      <ErrorState
        error={inventory.error}
        title="Couldn't load stock levels"
        onRetry={() => void inventory.refetch()}
      />
    );
  }
  const { items, pageInfo } = inventory.data;
  if (items.length === 0) {
    return query.lowStockOnly === "true" ? (
      <EmptyState
        title="Nothing is running low"
        description="Every book is above its alert threshold."
      />
    ) : (
      <EmptyState title="No books yet" description="Books you add show up here with their stock." />
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "book" : "books"}, lowest stock first
      </p>
      {/* relative: the visually hidden input labels are absolutely positioned; without a
          positioned ancestor they escaped this scroll box and widened the whole page. */}
      <TableFrame dimmed={inventory.isPlaceholderData} className="relative">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <caption className="sr-only">
            Stock per book. Add copies to restock, or change the alert threshold.
          </caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <ColumnHeader>Book</ColumnHeader>
              <ColumnHeader numeric>In stock</ColumnHeader>
              <ColumnHeader numeric>
                <span title="Copies held for orders whose payment is authorised but not yet captured">
                  Reserved
                </span>
              </ColumnHeader>
              <ColumnHeader numeric>Alert at</ColumnHeader>
              <ColumnHeader numeric>Restock</ColumnHeader>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((row) => (
              <StockRow key={row.id} row={row} query={query} />
            ))}
          </tbody>
        </table>
      </TableFrame>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => href({ page: p })}
        className="justify-self-center"
      />
    </div>
  );
}
