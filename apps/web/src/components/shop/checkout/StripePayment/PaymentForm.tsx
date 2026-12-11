"use client";

import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { type FormEvent, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Button } from "@/components/ui/Button";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { absoluteReturnUrl } from "../stripe-payment/absolute-return-url";
import { billingDetailsFor } from "../stripe-payment/billing-details-for";
import { paymentErrorMessage } from "../stripe-payment/payment-error-message";
import { TEST_CARDS } from "../stripe-payment/stripe-payment.constants";
import type { PaymentStepProps } from "../stripe-payment/stripe-payment.types";

export function PaymentForm({ amountCents, returnUrl, billingDetails }: PaymentStepProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    setError(null);
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: absoluteReturnUrl(returnUrl, window.location.origin),
        payment_method_data: { billing_details: billingDetailsFor(billingDetails) },
      },
    });
    // Only reached when the payment didn't go ahead: on success Stripe redirects.
    setError(localize(paymentErrorMessage(result.error)));
    setPaying(false);
  };

  return (
    <form onSubmit={(e) => void pay(e)} className="grid gap-4">
      <PaymentElement
        onReady={() => setReady(true)}
        options={{
          layout: "tabs",
          // Collected in the details step; passed to confirmPayment above.
          fields: {
            billingDetails: { name: "never", email: "never", address: "never", phone: "never" },
          },
        }}
      />

      <details className="text-xs text-ink-muted">
        <summary className="cursor-pointer select-none">{t("pay.testCards")}</summary>
        <ul className="mt-2 grid gap-1">
          {TEST_CARDS.map((card) => (
            <li key={card.number}>
              <span className="font-mono text-ink">{card.number}</span> · {localize(card.label)} ·{" "}
              {t("pay.anyDate")}
            </li>
          ))}
        </ul>
      </details>

      <p className="text-xs text-ink-muted">
        {t("pay.payingAs", { name: billingDetails.name, email: billingDetails.email })}
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        loading={paying}
        disabled={!stripe || !ready}
        className="w-full sm:w-auto sm:justify-self-start"
      >
        {t("pay.pay", { amount: formatCents(amountCents) })}
      </Button>
    </form>
  );
}
