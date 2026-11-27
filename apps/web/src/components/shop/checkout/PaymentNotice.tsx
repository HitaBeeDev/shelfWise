import type { PaymentProvider } from "@shelfwise/shared";

import { Landmark, RichT, T } from "@/i18n/client";

/**
 * The demo notice again, right above the payment form (DECISIONS D6): it belongs to the
 * checkout, not to the payment widget. Never dismissible. Says who takes the test payment:
 * the demo provider (simulated methods, CHECKLIST 25.8) or Stripe test mode.
 */
export function PaymentNotice({ provider = "stripe" }: { provider?: PaymentProvider }) {
  return (
    <Landmark
      as="aside"
      labelKey="notice.label"
      className="grid gap-1 rounded-sm border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
    >
      <p>
        <strong>
          <T k="notice.demo" />
        </strong>{" "}
        <T k={provider === "demo" ? "notice.simulated" : "notice.stripe"} />
      </p>
      <p className="text-ink-muted">
        <RichT
          k="notice.card"
          tags={{ card: <span className="font-mono whitespace-nowrap text-ink select-all" /> }}
        />
        {provider === "demo" ? <T k="notice.demoMore" /> : "."}
      </p>
    </Landmark>
  );
}
