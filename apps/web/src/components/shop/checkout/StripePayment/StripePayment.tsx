"use client";

import { Elements } from "@stripe/react-stripe-js";
import { useMemo } from "react";

import { useLang } from "@/i18n/client/use-lang";

import type { PaymentStepProps } from "../stripe-payment/stripe-payment.types";
import { appearance } from "./appearance";
import { getStripe } from "./get-stripe";
import { PaymentForm } from "./PaymentForm";

/**
 * Stripe's Payment Element: the order's PaymentIntent, created by
 * `POST /checkout` with `capture_method: manual`. "Pay" confirms it with
 * `stripe.confirmPayment()`; Stripe runs 3-D Secure when the card asks for it and then
 * sends the browser to `returnUrl` with `payment_intent` and `redirect_status`. The
 * confirmation page then shows what the API says (AUTHORIZED: "setting your books aside";
 * the webhook may arrive after the redirect). Nothing here decides the amount: the
 * server fixed it on the PaymentIntent.
 */
export function StripePayment(props: PaymentStepProps) {
  // Stripe can't swap the PaymentIntent of a mounted Elements: a new order remounts it.
  const lang = useLang();
  const options = useMemo(
    () => ({ clientSecret: props.clientSecret, appearance: appearance(), locale: lang }),
    [props.clientSecret, lang],
  );
  return (
    <Elements key={`${props.clientSecret}-${lang}`} stripe={getStripe()} options={options}>
      <PaymentForm {...props} />
    </Elements>
  );
}
