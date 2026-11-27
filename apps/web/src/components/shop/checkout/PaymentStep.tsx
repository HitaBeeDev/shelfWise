"use client";

import { T, useLocalizedRouter } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env";

import { succeededUrl } from "./demo/demo-payment";
import { DemoPayment } from "./demo/DemoPayment";
import type { PaymentStepProps } from "./stripe-payment";
import { StripePayment } from "./StripePayment";

/**
 * The checkout's payment step (CHECKLIST 18, 25.8): whoever the API chose for the order's
 * PaymentIntent. The demo provider's simulated methods, or Stripe's Payment Element for a
 * real test-mode PaymentIntent (or a plain notice when this deployment has no Stripe key).
 * Also the "retry payment" page's form.
 */
export function PaymentStep(props: PaymentStepProps) {
  if (props.provider === "demo") return <DemoOrderPayment {...props} />;
  if (!STRIPE_PUBLISHABLE_KEY) {
    return (
      <p
        role="status"
        className="rounded-sm border border-dashed border-line-strong p-4 text-sm text-ink-muted"
      >
        <T k="pay.notSetUp" />
      </p>
    );
  }
  return <StripePayment {...props} />;
}

/** The demo provider for an order: confirm the PaymentIntent, then on to the confirmation. */
function DemoOrderPayment({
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
