import { T } from "@/i18n/client";

import { formatCents } from "./PriceTag";

/**
 * ★ The VAT contained in an order's total (CHECKLIST 14.4): "darin enthalten 7% MwSt.:
 * 0,98 €". Book prices are gross by law (Buchpreisbindung, PAngV), so VAT is shown as
 * part of the total, never added. One component for the checkout summary, the
 * confirmation page and the order page, so the wording can't drift between them.
 * A `<dt>`/`<dd>` pair: render it inside the totals' `<dl>`.
 */
export function VatLine({ vatCents }: { vatCents: number }) {
  return (
    <div className="flex justify-between text-note text-ink-muted">
      <dt>
        <span lang="de">darin enthalten 7% MwSt.</span>
        <span className="sr-only">
          <T k="vat.srNote" />
        </span>
      </dt>
      <dd className="tabular-nums">{formatCents(vatCents)}</dd>
    </div>
  );
}
