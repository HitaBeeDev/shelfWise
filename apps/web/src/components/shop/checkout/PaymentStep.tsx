"use client";

import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env";

import { PaymentPlaceholder, type PaymentStepProps } from "./PaymentPlaceholder";
import { isMockClientSecret } from "./stripe-payment";
import { StripePayment } from "./StripePayment";

/**
 * The checkout's payment step (CHECKLIST 18): Stripe's Payment Element for a real
 * PaymentIntent, the test-card placeholder for the mock API's (`pnpm dev:mock`), and a
 * plain notice when this deployment has no Stripe test key.
 */
export function PaymentStep(props: PaymentStepProps) {
  if (isMockClientSecret(props.clientSecret)) return <PaymentPlaceholder {...props} />;
  if (!STRIPE_PUBLISHABLE_KEY) {
    return (
      <p
        role="status"
        className="rounded-sm border border-dashed border-line-strong p-4 text-sm text-ink-muted"
      >
        Card payments aren&apos;t set up on this deployment (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, a
        pk_test_ key). Your order is reserved for 24 hours.
      </p>
    );
  }
  return <StripePayment {...props} />;
}
