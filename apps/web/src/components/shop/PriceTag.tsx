import { T } from "@/i18n/client";
import { cn } from "@/lib/utils";

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/**
 * The only money formatter in the app (DECISIONS D2). Takes integer cents, gross.
 * Exported for totals in tables and order summaries, which still render through here.
 */
export function formatCents(cents: number): string {
  return euro.format(cents / 100);
}

const sizes = {
  sm: "text-sm",
  md: "text-xl",
  lg: "text-3xl",
} as const;

interface PriceTagProps {
  cents: number;
  size?: keyof typeof sizes;
  /** "inkl. 7% MwSt. · zzgl. Versand". Hide it in dense lists that show it once elsewhere. */
  showTaxNote?: boolean;
  className?: string;
}

/**
 * One fixed price per edition. No strike-through or sale variant: new books in
 * Germany can't be discounted (Buchpreisbindung, DECISIONS D6).
 */
export function PriceTag({ cents, size = "md", showTaxNote = true, className }: PriceTagProps) {
  return (
    <span className={cn("inline-flex flex-col gap-0.5", className)}>
      <span
        className={cn("font-serif leading-none font-semibold text-ink tabular-nums", sizes[size])}
      >
        {formatCents(cents)}
      </span>
      {showTaxNote && <TaxNote />}
    </span>
  );
}

/**
 * "incl. 7% VAT · plus shipping" ("inkl. 7% MwSt. · zzgl. Versand" in German), on its own:
 * the book page shows it under the price and stock row.
 */
export function TaxNote({ className }: { className?: string }) {
  return (
    <span className={cn("text-note text-ink-muted", className)}>
      <T k="vat.included" /> · <T k="vat.plusShipping" />
    </span>
  );
}
