"use client";

import { CHECKOUT_PAYMENT_METHODS, PAYMENT_METHOD_INFO } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { CardFields } from "./CardFields";
import { MethodOption } from "./MethodOption";
import { SepaFields } from "./SepaFields";
import type { useDemoPayment } from "./use-demo-payment";

export function PaymentMethodChooser({ payment }: { payment: ReturnType<typeof useDemoPayment> }) {
  const t = useT();
  const { selected, setChoice, method } = payment;
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm text-ink">{t("pay.method")}</legend>
      {payment.savedMethods.map((m) => (
        <MethodOption
          key={m.id}
          value={`saved:${m.id}`}
          selected={selected}
          onSelect={setChoice}
          label={m.label}
          hint={
            m.expMonth && m.expYear
              ? t("pay.savedExpires", {
                  date: `${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)}`,
                })
              : t("pay.saved")
          }
        />
      ))}
      {CHECKOUT_PAYMENT_METHODS.map((m) => (
        <MethodOption
          key={m}
          value={m}
          selected={selected}
          onSelect={setChoice}
          label={t(`method.${m}`)}
          hint={t(`method.${m}.note`)}
        >
          {m === "card" && method === "card" && (
            <CardFields card={payment.card} errors={payment.errors} onChange={payment.setCard} />
          )}
          {m === "sepa_debit" && method === "sepa_debit" && (
            <SepaFields sepa={payment.sepa} errors={payment.errors} onChange={payment.setSepa} />
          )}
          {(m === "paypal" || m === "klarna") && method === m && (
            <p className="pt-2 text-xs text-ink-muted">
              {t("pay.redirectNote", { provider: PAYMENT_METHOD_INFO[m].label })}
            </p>
          )}
        </MethodOption>
      ))}
    </fieldset>
  );
}
