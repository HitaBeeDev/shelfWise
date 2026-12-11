import type { Address } from "@shelfwise/shared";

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
