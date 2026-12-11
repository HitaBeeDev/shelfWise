"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { useLang } from "@/i18n/client/use-lang";

import { CreateAccountOffer } from "../CreateAccountOffer";
import { WhatHappensNext } from "../WhatHappensNext/WhatHappensNext";
import { confirmationView } from "./confirmation-view";
import { ConfirmationHeader } from "./ConfirmationHeader";
import { ConfirmationItems } from "./ConfirmationItems";
import { ConfirmationStatus } from "./ConfirmationStatus";
import { useOrderConfirmation } from "./use-order-confirmation";

export interface OrderConfirmationProps {
  orderNumber: string;
  redirectStatus: string | undefined;
}

/**
 * The page after payment. The webhook, not this redirect, decides whether an order is
 * paid (it may arrive after the browser does), so the status is polled until it's final.
 */
export function OrderConfirmation({ orderNumber, redirectStatus }: OrderConfirmationProps) {
  const lang = useLang();
  const confirmation = useOrderConfirmation(orderNumber);
  const { status, order } = confirmation;
  const view = confirmationView(
    status,
    confirmation.cancelReason,
    order?.email,
    redirectStatus === "failed",
    orderNumber,
    lang,
  );
  const problem = view.kind === "problem";

  return (
    <div className="grid gap-8">
      <ConfirmationHeader problem={problem} orderNumber={orderNumber} />
      <ConfirmationStatus
        view={view}
        status={status}
        statusFailed={confirmation.statusFailed}
        tookTooLong={confirmation.tookTooLong}
        orderNumber={orderNumber}
      />
      {!problem && !confirmation.statusFailed && (
        <WhatHappensNext
          orderNumber={orderNumber}
          status={status}
          method={order?.shippingMethod}
          signedIn={confirmation.signedIn}
        />
      )}
      {order ? (
        <ConfirmationItems order={order} />
      ) : confirmation.loadingOrder ? (
        <Skeleton className="h-40 w-full" />
      ) : null}
      {!problem && <CreateAccountOffer orderNumber={orderNumber} />}
    </div>
  );
}
