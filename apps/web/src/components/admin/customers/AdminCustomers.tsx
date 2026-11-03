"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { adminOrdersHref } from "@/lib/admin-order-params";
import { endpoint } from "@/lib/api";
import { formatDate } from "@/lib/order-status";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

function useCustomersUrl() {
  const router = useRouter();
  const params = useSearchParams();
  const page = Number(params.get("page"));
  const query = {
    q: params.get("q")?.trim() || undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
  const href = ({ q = query.q, page: p }: { q?: string; page?: number }) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (p && p > 1) next.set("page", String(p));
    const s = next.toString();
    return s ? `${routes.admin.customers()}?${s}` : routes.admin.customers();
  };
  return { query, href, setQ: (q?: string) => router.replace(href({ q })) };
}

/** Orders page searched by this email or number (the orders search matches both). */
const ordersFor = (q: string) => adminOrdersHref(new URLSearchParams(), { q });

function Search() {
  const { query, setQ } = useCustomersUrl();
  const [text, setText] = useState(query.q ?? "");
  const id = useId();

  useEffect(() => {
    const next = text.trim();
    if (next === (query.q ?? "")) return;
    const timer = setTimeout(() => setQ(next || undefined), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `setQ` is rebuilt every render
  }, [text, query.q]);

  return (
    <div role="search" aria-label="Find customers" className="grid max-w-md gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
        Search
      </label>
      <Input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Name or email"
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  );
}

function CustomersTable() {
  const { query, href } = useCustomersUrl();
  const customers = useQuery({
    queryKey: adminKeys.customers(query),
    queryFn: ({ signal }) => endpoint("admin.customers.list", { query, signal }),
    placeholderData: keepPreviousData,
  });

  if (customers.isPending) {
    return (
      <SkeletonGroup label="Loading customers…" className="grid gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </SkeletonGroup>
    );
  }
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
      <div
        className={cn(
          "overflow-x-auto rounded-md border border-line bg-surface transition-opacity",
          customers.isPlaceholderData && "opacity-60",
        )}
        aria-busy={customers.isPlaceholderData}
      >
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">
            Customers with their number of orders and lifetime value.
          </caption>
          <thead className="border-b border-line bg-surface-sunken text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Customer
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span title="Every order, whatever its status">Orders</span>
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span title="Total of paid orders, incl. VAT and shipping; refunds excluded">
                  Lifetime value
                </span>
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Last order
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Customer since
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((c) => (
              <tr key={c.id} className="hover:bg-surface-sunken">
                <th scope="row" className="max-w-72 px-4 py-2.5 font-normal">
                  <span className="block truncate font-medium text-ink">{c.name}</span>
                  <a
                    href={`mailto:${c.email}`}
                    className="block truncate text-xs text-ink-muted hover:text-accent hover:underline"
                  >
                    {c.email}
                  </a>
                </th>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {c.orderCount > 0 ? (
                    <Link
                      href={ordersFor(c.email)}
                      className="text-accent underline-offset-4 hover:underline"
                      aria-label={`${c.orderCount} orders by ${c.name}`}
                    >
                      {c.orderCount}
                    </Link>
                  ) : (
                    <span className="text-ink-muted">0</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                  {formatCents(c.lifetimeValueCents)}
                </td>
                <td className="px-4 py-2.5">
                  {c.lastOrderNumber ? (
                    <Link
                      href={ordersFor(c.lastOrderNumber)}
                      className="font-mono text-xs text-ink underline-offset-4 hover:underline"
                    >
                      {c.lastOrderNumber}
                    </Link>
                  ) : (
                    <span className="text-ink-muted">–</span>
                  )}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">
                  {formatDate(c.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={pageInfo.page}
        totalPages={pageInfo.totalPages}
        hrefForPage={(p) => href({ page: p })}
        className="justify-self-center"
      />
    </div>
  );
}

/** Registered customers, highest lifetime value first. */
export function AdminCustomers() {
  return (
    <div className="grid gap-6">
      <Search />
      <CustomersTable />
    </div>
  );
}
