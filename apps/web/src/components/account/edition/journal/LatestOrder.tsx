"use client";

import type { OrderSummary } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { useBuyAgain } from "@/components/account/orders/use-buy-again";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ORDER_STATUS_TONE } from "@/lib/order-status/order-status.constants";
import { orderKeys } from "@/lib/query-keys/account-keys";
import { routes } from "@/lib/routes";

import { currentShipment } from "../data/current-shipment";
import { ShipmentLine } from "./ShipmentLine";

export function LatestOrder({ order }: { order: OrderSummary }) {
  const t = useT();
  const format = useFormat();
  // The order page's own query, so opening it from here is instant.
  const detail = useQuery({
    queryKey: orderKeys.detail(order.number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: order.number }, signal }),
  });
  const shipment = detail.data && currentShipment(detail.data.shipments);
  const buyAgain = useBuyAgain(order.number);

  return (
    <div className="grid gap-3 bg-surface-sunken p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid gap-1">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-semibold uppercase">
            {t("edition.journal.latestOrder")}
          </span>
          <Badge variant={ORDER_STATUS_TONE[order.status]}>
            {t(`orderStatus.${order.status}`)}
          </Badge>
        </p>
        <p className="text-sm text-ink-muted">
          <Link
            href={routes.accountOrder(order.number)}
            className="font-mono text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {order.number}
          </Link>{" "}
          · {format.date(order.createdAt)} · {formatCents(order.totalCents)}
        </p>
        {shipment && <ShipmentLine shipment={shipment} />}
      </div>
      <button
        type="button"
        disabled={buyAgain.isPending}
        onClick={() => buyAgain.mutate()}
        className="justify-self-start border-2 border-ink px-3 py-2 text-xs font-bold uppercase transition-colors duration-(--motion-fast) ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {t("orderActions.buyAgain")}
      </button>
    </div>
  );
}
