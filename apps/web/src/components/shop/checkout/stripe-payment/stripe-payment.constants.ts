/** Stripe's test cards, shown in the demo (test mode only) and in docs/STRIPE.md. */
export const TEST_CARDS = [
  { number: "4242 4242 4242 4242", label: "Payment succeeds" },
  { number: "4000 0025 0000 3155", label: "Asks for 3-D Secure, then succeeds" },
  { number: "4000 0000 0000 9995", label: "Declined (insufficient funds)" },
] as const;
