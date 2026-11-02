/**
 * The demo notice again, right above the payment form (DECISIONS D6): it belongs to the
 * checkout, not to the payment widget, so it stays when Stripe's Payment Element replaces
 * the placeholder in Phase 18. Never dismissible.
 */
export function PaymentNotice() {
  return (
    <aside
      aria-label="Test payments only"
      className="grid gap-1 rounded-sm border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
    >
      <p>
        <strong>This is a demo shop.</strong> Payments run in Stripe test mode: no real money moves
        and no books are shipped.
      </p>
      <p className="text-ink-muted">
        Pay with the test card{" "}
        <span className="font-mono whitespace-nowrap text-ink select-all">4242 4242 4242 4242</span>
        , any future expiry date and any CVC.
      </p>
    </aside>
  );
}
