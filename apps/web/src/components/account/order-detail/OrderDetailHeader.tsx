"use client";

import { hasInvoice, type Order } from "@shelfwise/shared";

import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/button-classes";
import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { ORDER_STATUS_TONE } from "@/lib/order-status/order-status.constants";
import { routes } from "@/lib/routes";

import { InvoiceButton } from "../InvoiceButton";
import { OrderActions } from "../OrderActions/OrderActions";

export function OrderDetailHeader({ order }: { order: Order }) {
  const t = useT();
  const format = useFormat();
  return (
    <header className="grid gap-2">
      <Link
        href={routes.accountOrders()}
        className="justify-self-start text-sm text-ink-muted hover:text-ink pointer-coarse:py-1"
      >
        {t("orderDetail.back")}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl text-ink sm:text-3xl">{order.number}</h1>
        <Badge variant={ORDER_STATUS_TONE[order.status]}>{t(`orderStatus.${order.status}`)}</Badge>
      </div>
      <p className="text-sm text-ink-muted">
        {t("orderDetail.orderedOn", { date: format.date(order.createdAt) })}
      </p>
      <div className="flex flex-wrap items-start gap-3 pt-1">
        {order.status === "PENDING" && (
          <Link href={routes.checkoutPay(order.number)} className={buttonClasses({ size: "sm" })}>
            {t("orderDetail.completePayment")}
          </Link>
        )}
        {hasInvoice(order.status) && <InvoiceButton orderNumber={order.number} />}
      </div>
      <OrderActions order={order} />
    </header>
  );
}
