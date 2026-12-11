"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client/use-t";

import type { DemoPaymentProps } from "./DemoPayment.types";
import { ErrorMessage } from "./ErrorMessage";
import { payButtonLabel } from "./pay-button-label";
import { payOnEnter } from "./pay-on-enter";
import { PayButton } from "./PayButton";
import { PaymentDialogs } from "./PaymentDialogs";
import { PaymentMethodChooser } from "./PaymentMethodChooser";
import { useDemoPayment } from "./use-demo-payment";

/** Each method runs its real flow, simulated. The server decides the outcome and the amount. */
export function DemoPayment(props: DemoPaymentProps) {
  const { amountCents, payVerb = "pay" } = props;
  const t = useT();
  const payment = useDemoPayment(props);
  const { pay, busy, message, method } = payment;

  if (amountCents === 0) {
    return (
      <div className="grid gap-3" onKeyDown={(e) => payOnEnter(e, pay)}>
        <p className="border-l-2 border-ink pl-3 text-sm">{t("pay.covered")}</p>
        {message && <ErrorMessage>{message}</ErrorMessage>}
        <PayButton busy={busy} onClick={pay}>
          {t("pay.placeOrder")}
        </PayButton>
      </div>
    );
  }

  return (
    <div className="grid gap-5" onKeyDown={(e) => payOnEnter(e, pay)}>
      <PaymentMethodChooser payment={payment} />
      {payment.canSave && (
        <Checkbox
          label={t(method === "card" ? "pay.saveCard" : "pay.saveAccount")}
          description={t("pay.saveHint")}
          checked={payment.save}
          onChange={(e) => payment.setSave(e.target.checked)}
        />
      )}
      {message && <ErrorMessage>{message}</ErrorMessage>}
      <PayButton busy={busy} onClick={pay}>
        {payButtonLabel(t, method, payVerb, amountCents)}
      </PayButton>
      <PaymentDialogs payment={payment} amountCents={amountCents} email={props.email} />
    </div>
  );
}
