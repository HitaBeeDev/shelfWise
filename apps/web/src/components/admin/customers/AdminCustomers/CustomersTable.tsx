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
import { CustomerRow } from "./CustomerRow";
import { useCustomersUrl } from "./use-customers-url";

export function CustomersTable() {
  const { query, href } = useCustomersUrl();
  const customers = useQuery({
    queryKey: adminKeys.customers(query),
    queryFn: ({ signal }) => endpoint("admin.customers.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (customers.isPending)
    return <TableLoading label="Loading customers…" rowClassName="h-12 w-full" />;
  if (customers.isError) {
    return (
      <ErrorState
        error={customers.error}
        title="Couldn't load customers"
        onRetry={() => void customers.refetch()}
      />
    );
  }
  const { items, pageInfo } = customers.data;
  if (items.length === 0) {
    return query.q ? (
      <EmptyState
        title="No customers match"
        description="Search for part of a name or email address."
      />
    ) : (
      <EmptyState
        title="No customers yet"
        description="People who create an account show up here. Guest orders are in Orders."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {pageInfo.totalItems} {pageInfo.totalItems === 1 ? "customer" : "customers"}, highest
        lifetime value first
      </p>
      <TableFrame dimmed={customers.isPlaceholderData}>
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">
            Customers with their number of orders and lifetime value.
          </caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <ColumnHeader>Customer</ColumnHeader>
              <ColumnHeader numeric>
                <span title="Every order, whatever its status">Orders</span>
              </ColumnHeader>
              <ColumnHeader numeric>
                <span title="Total of paid orders, incl. VAT and shipping; refunds excluded">
                  Lifetime value
                </span>
              </ColumnHeader>
              <ColumnHeader>Last order</ColumnHeader>
              <ColumnHeader>Customer since</ColumnHeader>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((c) => (
              <CustomerRow key={c.id} customer={c} />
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
