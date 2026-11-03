"use client";

import type { AdminKpis } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { formatCents } from "@/components/shop/PriceTag";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { endpoint } from "@/lib/api";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { RevenueChart } from "./RevenueChart";

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "last7Days", label: "Last 7 days" },
  { key: "last30Days", label: "Last 30 days" },
] as const satisfies { key: keyof AdminKpis["orders"]; label: string }[];

const count = new Intl.NumberFormat("en-GB");

function plural(n: number, one: string, many: string) {
  return `${count.format(n)} ${n === 1 ? one : many}`;
}

function Tile({
  label,
  value,
  detail,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <Card className={cn("grid content-start gap-1", tone === "warning" && "border-warning/40")}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "font-serif text-3xl font-semibold tracking-tight tabular-nums",
          tone === "warning" && "text-warning",
        )}
      >
        {value}
      </dd>
      {detail && <dd className="text-sm text-ink-muted">{detail}</dd>}
    </Card>
  );
}

function TopBooks({ books }: { books: AdminKpis["topBooks"] }) {
  if (books.length === 0) {
    return (
      <EmptyState
        title="No sales yet"
        description="Books sold in the last 30 days show up here, best sellers first."
      />
    );
  }
  return (
    <ol className="divide-y divide-line rounded-md border border-line bg-surface">
      {books.map(({ product, unitsSold, revenueCents }, i) => (
        <li key={product.id} className="flex items-center gap-4 px-4 py-3">
          <span className="w-5 text-right font-mono text-sm text-ink-muted tabular-nums">
            {i + 1}
          </span>
          <BookCover
            title={product.title}
            authorNames={product.authorNames}
            coverId={product.coverId}
            imageUrl={product.coverUrl}
            genreSlug={product.genre?.slug}
            sizes="40px"
            className="w-10 shrink-0"
          />
          <div className="grid min-w-0 flex-1 gap-0.5">
            <Link
              href={routes.book(product.slug)}
              className="truncate font-medium text-ink underline-offset-4 hover:underline"
            >
              {product.title}
            </Link>
            <span className="truncate text-sm text-ink-muted">{product.authorNames}</span>
          </div>
          <div className="grid shrink-0 gap-0.5 text-right">
            <span className="font-medium tabular-nums">{formatCents(revenueCents)}</span>
            <span className="text-sm text-ink-muted tabular-nums">
              {plural(unitsSold, "copy", "copies")}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Loading() {
  return (
    <SkeletonGroup label="Loading the dashboard…" className="grid gap-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {PERIODS.map((p) => (
          <Skeleton key={p.key} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-80" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-80" />
    </SkeletonGroup>
  );
}

/** Headline numbers: revenue and orders per period, AOV, low stock, top books (30 days). */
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
            <Tile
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
        <Tile
          label="Average order value"
          value={formatCents(kpis.averageOrderValueCents)}
          detail="Paid orders, last 30 days"
        />
        <Tile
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
