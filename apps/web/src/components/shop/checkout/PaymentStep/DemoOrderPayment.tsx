"use client";

import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { endpoint } from "@/lib/api/endpoint";

import { succeededUrl } from "../demo/demo-payment/succeeded-url";
import { DemoPayment } from "../demo/DemoPayment/DemoPayment";
import type { PaymentStepProps } from "../stripe-payment/stripe-payment.types";

export function DemoOrderPayment({
  clientSecret,
  amountCents,
  returnUrl,
  billingDetails,
}: PaymentStepProps) {
  const router = useLocalizedRouter();
  return (
    <DemoPayment
      amountCents={amountCents}
      email={billingDetails.email}
      holderName={billingDetails.name}
      confirm={(payment) => endpoint("payments.demoConfirm", { body: { clientSecret, payment } })}
      // Like Stripe's return_url: the confirmation page polls the order the server confirmed.
      onSucceeded={() => router.push(succeededUrl(returnUrl))}
    />
  );
}
