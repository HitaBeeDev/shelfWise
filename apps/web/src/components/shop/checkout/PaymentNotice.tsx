import type { PaymentProvider } from "@shelfwise/shared";

/**
 * The demo notice again, right above the payment form (DECISIONS D6): it belongs to the
 * checkout, not to the payment widget. Never dismissible. Says who takes the test payment:
 * the demo provider (simulated methods, CHECKLIST 25.8) or Stripe test mode.
 */
export function PaymentNotice({ provider = "stripe" }: { provider?: PaymentProvider }) {
  return (
    <aside
      aria-label="Test payments only"
      className="grid gap-1 rounded-sm border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
    >
      <p>
        <strong>This is a demo shop.</strong>{" "}
        {provider === "demo"
          ? "Payments are simulated: no real money moves and no books are shipped."
          : "Payments run in Stripe test mode: no real money moves and no books are shipped."}
      </p>
      <p className="text-ink-muted">
        Pay with the test card{" "}
        <span className="font-mono whitespace-nowrap text-ink select-all">4242 4242 4242 4242</span>
        , any future expiry date and any CVC
        {provider === "demo" ? ", or try PayPal, a wallet, SEPA or Klarna." : "."}
      </p>
    </aside>
  );
}
