"use client";

import { useQuery } from "@tanstack/react-query";

import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { CancelledLines } from "./order-detail/CancelledLines";
import { OrderDelivery } from "./order-detail/OrderDelivery";
import { OrderDetailFallback } from "./order-detail/OrderDetailFallback";
import { OrderDetailHeader } from "./order-detail/OrderDetailHeader";
import { OrderDetailTotals } from "./order-detail/OrderDetailTotals";
import { OrderItemRow } from "./order-detail/OrderItemRow";
import { OrderReturns } from "./OrderReturns/OrderReturns";
import { OrderTimeline } from "./OrderTimeline";
import { Shipments } from "./Shipments/Shipments";

export function OrderDetail({ number }: { number: string }) {
  const query = useQuery({
    queryKey: orderKeys.detail(number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number }, signal }),
  });
  const t = useT();

  if (query.isPending || query.isError) {
    return (
      <OrderDetailFallback
        pending={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const order = query.data;
  return (
    <article className="grid gap-8">
      <OrderDetailHeader order={order} />
      <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div className="grid content-start gap-8">
          <section aria-labelledby="items-heading" className="grid gap-3">
            <h2 id="items-heading" className="font-serif text-xl">
              {t("orderDetail.books")}
            </h2>
            <ul className="divide-y divide-line rounded-md border border-line bg-surface">
              {order.items.map((item) => (
                <OrderItemRow key={item.id} order={order} item={item} />
              ))}
            </ul>
            <CancelledLines lines={order.cancelledLines} />
            <OrderDetailTotals order={order} />
          </section>
          <Shipments shipments={order.shipments} />
          <OrderReturns orderNumber={order.number} />
          <OrderDelivery order={order} />
        </div>
        <section
          aria-labelledby="status-heading"
          className="h-fit rounded-md border border-line bg-surface p-5 lg:sticky lg:top-24"
        >
          <h2 id="status-heading" className="mb-4 font-serif text-xl">
            {t("orderDetail.status")}
          </h2>
          <OrderTimeline order={order} />
        </section>
      </div>
    </article>
  );
}
