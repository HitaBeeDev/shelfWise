"use client";

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { type Appearance, loadStripe, type Stripe } from "@stripe/stripe-js";
import { type FormEvent, useMemo, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { useLang, useLocalizeMessage, useT } from "@/i18n/client";
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env";

import type { PaymentStepProps } from "./stripe-payment";
import {
  absoluteReturnUrl,
  billingDetailsFor,
  paymentErrorMessage,
  TEST_CARDS,
} from "./stripe-payment";

/** Loaded once, on the payment step only: Stripe.js comes from js.stripe.com. */
let stripePromise: Promise<Stripe | null> | null = null;
const getStripe = () => (stripePromise ??= loadStripe(STRIPE_PUBLISHABLE_KEY!));

/** The site's own colours (CSS variables, light or dark) for the Stripe iframe. */
function appearance(): Appearance {
  // Rendered on the server too (a client component): Stripe's defaults there.
  if (typeof document === "undefined") return { theme: "stripe" };
  const css = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return {
    theme: "stripe",
    variables: {
      colorPrimary: token("--accent", "#8a2e1f"),
      colorText: token("--ink", "#221c16"),
      colorBackground: token("--surface", "#ffffff"),
      colorDanger: token("--danger", "#b42318"),
      borderRadius: "4px",
    },
  };
}

/**
 * ★ Stripe's Payment Element (CHECKLIST 18): the order's PaymentIntent, created by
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

function PaymentForm({ amountCents, returnUrl, billingDetails }: PaymentStepProps) {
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
