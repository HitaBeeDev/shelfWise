import type { Metadata } from "next";
import { Suspense } from "react";

import { OrderList } from "@/components/account/OrderList";
import { Skeleton } from "@/components/ui/Skeleton";
import { parseOrderFilters } from "@/lib/order-filters";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

type Props = PageProps<"/account/orders">;

async function List({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const raw = params.page;
  const page = Number(Array.isArray(raw) ? raw[0] : raw);
  return (
    <OrderList
      page={Number.isInteger(page) && page > 0 ? page : 1}
      filters={parseOrderFilters(params)}
    />
  );
}

export default function OrdersPage({ searchParams }: Props) {
  return (
    <div className="grid content-start gap-6">
      <h1 className="font-serif text-4xl tracking-tight">My orders</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
