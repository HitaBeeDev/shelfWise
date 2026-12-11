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
