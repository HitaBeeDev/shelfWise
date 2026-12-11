"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { ErrorState } from "@/components/ui/ErrorState";
import { endpoint } from "@/lib/api/endpoint";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

import { RevenueChart } from "../RevenueChart/RevenueChart";
import { StatTile } from "../StatTile";
import { count, PERIODS } from "./DashboardKpis.constants";
import { Loading } from "./Loading";
import { plural } from "./plural";
import { TopBooks } from "./TopBooks";

export function DashboardKpis() {
  const query = useQuery({
    queryKey: adminKeys.kpis(),
    queryFn: ({ signal }) => endpoint("admin.kpis", { signal }),
  });

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load the dashboard"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const kpis = query.data;
  const lowStock = kpis.lowStockCount;

  return (
    <div className="grid gap-8">
      <section aria-labelledby="kpi-revenue" className="grid gap-3">
        <h2 id="kpi-revenue" className="font-serif text-xl">
          Revenue
        </h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          {PERIODS.map(({ key, label }) => (
            <StatTile
              key={key}
              label={label}
              value={formatCents(kpis.revenueCents[key])}
              detail={plural(kpis.orders[key], "paid order", "paid orders")}
            />
          ))}
        </dl>
        <RevenueChart series={kpis.revenueSeries} />
      </section>

      <dl className="grid gap-4 sm:grid-cols-2">
        <StatTile
          label="Average order value"
          value={formatCents(kpis.averageOrderValueCents)}
          detail="Paid orders, last 30 days"
        />
        <StatTile
          label="Low stock"
          value={count.format(lowStock)}
          tone={lowStock > 0 ? "warning" : "default"}
          detail={
            <Link
              href={routes.admin.inventory({ lowOnly: lowStock > 0 })}
              className="text-accent underline-offset-4 hover:underline"
            >
              {lowStock > 0 ? "Restock in inventory" : "View inventory"}
            </Link>
          }
        />
      </dl>

      <section aria-labelledby="kpi-top-books" className="grid gap-3">
        <h2 id="kpi-top-books" className="font-serif text-xl">
          Top books <span className="text-base text-ink-muted">· last 30 days</span>
        </h2>
        <TopBooks books={kpis.topBooks} />
      </section>
    </div>
  );
}
