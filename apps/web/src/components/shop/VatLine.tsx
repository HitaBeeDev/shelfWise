import { T } from "@/i18n/client/T";

import { formatCents } from "./PriceTag/format-cents";

/**
 * Book prices are gross by law (Buchpreisbindung, PAngV), so VAT is shown as contained,
 * never added. One component so the wording can't drift. Render inside the totals' `<dl>`.
 */
export function VatLine({ vatCents }: { vatCents: number }) {
  return (
    <div className="flex justify-between text-note text-ink-muted">
      <dt>
        <T k="vat.contained" />
      </dt>
      <dd className="tabular-nums">{formatCents(vatCents)}</dd>
    </div>
  );
}
