"use client";

import { T } from "@/i18n/client/T";
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env";

import type { PaymentStepProps } from "../stripe-payment/stripe-payment.types";
import { StripePayment } from "../StripePayment/StripePayment";
import { DemoOrderPayment } from "./DemoOrderPayment";

/**
 * The provider is whichever the API chose for the order's PaymentIntent. Also used by the
 * "retry payment" page.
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
