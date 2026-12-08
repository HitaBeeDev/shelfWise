import { T } from "@/i18n/client";

import { formatCents } from "./PriceTag";

/**
 * ★ The VAT contained in an order's total (CHECKLIST 14.4): "Includes 7% VAT: 0,98 €",
 * in German "darin enthalten 7% MwSt.". Book prices are gross by law (Buchpreisbindung,
 * PAngV), so VAT is shown as part of the total, never added; each language says it in
 * its own words. One component for the checkout summary, the
 * confirmation page and the order page, so the wording can't drift between them.
 * A `<dt>`/`<dd>` pair: render it inside the totals' `<dl>`.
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
