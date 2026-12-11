"use client";

import { type Order, orderChangeWindow } from "@shelfwise/shared";
import { useState } from "react";

import { useBuyAgain } from "@/components/account/orders/use-buy-again";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/button-classes";
import { useToast } from "@/components/ui/toast/use-toast";
import { Link } from "@/i18n/client/Link";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { AddressDialog } from "./AddressDialog";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { useSetOrder } from "./use-set-order";

/**
 * Driven by the shared `orderChangeWindow()`. When something isn't possible any more, the
 * page says why instead of hiding it.
 */
export function OrderActions({ order }: { order: Order }) {
  const changes = orderChangeWindow(order.status);
  const toast = useToast();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [editAddress, setEditAddress] = useState(false);
  const t = useT();
  const localize = useLocalizeMessage();

  const setOrder = useSetOrder(order.number);
  const buyAgain = useBuyAgain(order.number);

  const returnable = order.status === "DELIVERED" || order.status === "SHIPPED";

  return (
    <section aria-labelledby="actions-heading" className="grid gap-3">
      <h2 id="actions-heading" className="sr-only">
        {t("orderActions.heading")}
      </h2>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          loading={buyAgain.isPending}
          onClick={() => buyAgain.mutate()}
        >
          {t("orderActions.buyAgain")}
        </Button>
        {changes.canChangeAddress && (
          <Button variant="secondary" size="sm" onClick={() => setEditAddress(true)}>
            {t("orderActions.changeAddress")}
          </Button>
        )}
        {changes.canCancel && (
          <Button variant="secondary" size="sm" onClick={() => setConfirmCancel(true)}>
            {t("orderActions.cancel")}
          </Button>
        )}
        {returnable && (
          <Link
            href={routes.accountOrderReturn(order.number)}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            {t("orderActions.return")}
          </Link>
        )}
        <Link
          href={routes.support(order.number)}
          className={buttonClasses({ variant: "ghost", size: "sm" })}
        >
          {t("orderActions.contact")}
        </Link>
      </div>
      {changes.reason && <p className="text-sm text-ink-muted">{localize(changes.reason)}</p>}

      <CancelOrderDialog
        orderNumber={order.number}
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onCancelled={setOrder}
      />
      {editAddress && (
        <AddressDialog
          order={order}
          canChangeMethod={changes.canChangeMethod}
          onClose={() => setEditAddress(false)}
          onSaved={(next) => {
            setOrder(next);
            setEditAddress(false);
            toast({ title: t("orderActions.deliveryUpdated") });
          }}
        />
      )}
    </section>
  );
}
