import type { Address, PaymentProvider } from "@shelfwise/shared";

/**
 * Kept out of the component so they can be tested without a browser.
 */

/**
 * `amountCents` only labels the button; the amount itself is fixed by the server.
 */
export interface PaymentStepProps {
  provider?: PaymentProvider;
  clientSecret: string;
  amountCents: number;
  currency: "EUR";
  returnUrl: string;
  billingDetails: { email: string; name: string; address: Address };
}

/**
 * The Payment Element's billing fields are set to "never", so Stripe requires every one of
 * them here.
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

export const absoluteReturnUrl = (returnUrl: string, origin: string) =>
  new URL(returnUrl, origin).href;

/**
 * Card and validation errors carry Stripe's own shopper-facing message; anything else is
 * ours to word.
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
