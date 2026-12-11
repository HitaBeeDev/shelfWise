"use client";

import { orderChangeWindow, type OrderStatus } from "@shelfwise/shared";

import { WITHDRAWAL_DAYS } from "@/content/withdrawal/withdrawal.constants";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function CancelWindow({
  orderNumber,
  status,
  signedIn,
}: {
  orderNumber: string;
  status: OrderStatus | undefined;
  signedIn: boolean;
}) {
  const t = useT();
  // Unknown yet (first poll): the order exists and isn't paid, as PENDING.
  const changes = orderChangeWindow(status ?? "PENDING");
  const link = "font-medium text-accent underline-offset-4 hover:underline";
  const manage = signedIn ? routes.accountOrder(orderNumber) : routes.support(orderNumber);

  return (
    <div className="grid gap-1.5 rounded-sm border border-line bg-surface-sunken p-4 text-sm">
      <h3 className="font-medium text-ink">
        {t(changes.canCancel ? "next.cancelOpen" : "next.cancelClosed")}
      </h3>
      <p className="text-pretty text-ink-muted">
        {changes.canCancel
          ? t(signedIn ? "next.cancelOpenText" : "next.cancelOpenGuest")
          : changes.canChangeAddress
            ? t(signedIn ? "next.addressText" : "next.addressGuest")
            : null}{" "}
        {t("next.withdraw", { days: WITHDRAWAL_DAYS })}
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        {(changes.canCancel || changes.canChangeAddress) && (
          <Link href={manage} className={link}>
            {t(signedIn ? "next.manage" : "next.contact")}
          </Link>
        )}
      </p>
    </div>
  );
}
