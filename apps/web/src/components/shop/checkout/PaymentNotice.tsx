import type { PaymentProvider } from "@shelfwise/shared";

import { Landmark } from "@/i18n/client/Landmark";
import { RichT } from "@/i18n/client/RichT";
import { T } from "@/i18n/client/T";

/**
 * Part of the checkout, not the payment widget, and never dismissible (DECISIONS D6).
 */
export function PaymentNotice({ provider = "stripe" }: { provider?: PaymentProvider }) {
  return (
    <Landmark
      as="aside"
      labelKey="notice.label"
      className="grid gap-1 border-l-2 border-lime pl-3 text-sm text-ink"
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
