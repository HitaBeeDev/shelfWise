import { Suspense } from "react";

import { OrderList } from "@/components/account/OrderList";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";
import { parseOrderFilters } from "@/lib/order-filters";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.orders");

type Props = PageProps<"/[lang]/account/orders">;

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
      <h1 className="font-serif text-4xl tracking-tight">
        <T k="accountPage.orders" />
      </h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
