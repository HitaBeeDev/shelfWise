import type { Address, PaymentProvider } from "@shelfwise/shared";

/**
 * Pure helpers for the Stripe Payment Element step (CHECKLIST 18), kept out of the
 * component so they can be tested without a browser.
 */

/**
 * The payment step's props:
 * - `clientSecret` mounts `<Elements options={{ clientSecret }}>` for the order's
 *   PaymentIntent (`capture_method: manual`, created by POST /checkout)
 * - `returnUrl` is passed to `stripe.confirmPayment()`; Stripe redirects there after the
 *   payment (including 3-D Secure) and adds `payment_intent` and `redirect_status`
 * - `billingDetails` fill `confirmParams.payment_method_data.billing_details`
 * - `amountCents` labels the button; the amount itself is fixed by the server
 */
export interface PaymentStepProps {
  /** Stripe's Payment Element, or the demo provider (CHECKLIST 25.8). Default stripe. */
  provider?: PaymentProvider;
  clientSecret: string;
  amountCents: number;
  currency: "EUR";
  returnUrl: string;
  billingDetails: { email: string; name: string; address: Address };
}

/**
 * `confirmParams.payment_method_data.billing_details`: what checkout already collected,
 * so the Payment Element doesn't ask again (its billing fields are set to "never", and
 * Stripe then requires every one of them here).
 */
export function billingDetailsFor(details: { email: string; name: string; address: Address }) {
  const { address } = details;
  return {
    name: details.name,
    email: details.email,
    phone: "",
    address: {
      line1: address.line1,
      line2: address.line2 ?? "",
      postal_code: address.postalCode,
      city: address.city,
      state: "",
      country: address.country,
    },
  };
}

/** Stripe needs an absolute `return_url`; checkout passes the confirmation page's path. */
export const absoluteReturnUrl = (returnUrl: string, origin: string) =>
  new URL(returnUrl, origin).href;

/**
 * What to tell the shopper when `confirmPayment()` returns an error. Card and validation
 * errors carry Stripe's own, shopper-facing message ("Your card was declined."); anything
 * else is ours to word.
 */
export function paymentErrorMessage(error: { type?: string; message?: string }): string {
  if ((error.type === "card_error" || error.type === "validation_error") && error.message) {
    return error.message;
  }
  return "The payment couldn't be completed. Nothing was charged; please try again.";
}

/** Stripe's test cards, shown in the demo (test mode only) and in docs/STRIPE.md. */
export const TEST_CARDS = [
  { number: "4242 4242 4242 4242", label: "Payment succeeds" },
  { number: "4000 0025 0000 3155", label: "Asks for 3-D Secure, then succeeds" },
  { number: "4000 0000 0000 9995", label: "Declined (insufficient funds)" },
] as const;
