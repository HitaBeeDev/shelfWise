"use client";

import { type Order, orderChangeWindow } from "@shelfwise/shared";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { ORDER_ACTION } from "../archive.constants";

export function OrderPanelActions({ order, number }: { order: Order; number: string }) {
  const t = useT();
  const changes = orderChangeWindow(order.status);
  const returnable = order.status === "DELIVERED" || order.status === "SHIPPED";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={routes.accountOrder(number)}
        className={cn(ORDER_ACTION, "bg-ink text-paper hover:bg-ink/85")}
      >
        {t("archive.fullOrder")}
        <Arrow className="size-3" />
      </Link>
      {order.status === "PENDING" && (
        <Link href={routes.checkoutPay(order.number)} className={ORDER_ACTION}>
          {t("orderDetail.completePayment")}
        </Link>
      )}
      {returnable && (
        <Link href={routes.accountOrderReturn(order.number)} className={ORDER_ACTION}>
          {t("orderActions.return")}
        </Link>
      )}
      {(changes.canCancel || changes.canChangeAddress) && (
        <Link href={routes.accountOrder(order.number)} className={ORDER_ACTION}>
          {t("archive.changeOrCancel")}
        </Link>
      )}
    </div>
  );
}
