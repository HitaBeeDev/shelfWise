import { cn } from "@/lib/utils";

import { formatCents } from "./format-cents";
import { TaxNote } from "./TaxNote";

export const sizes = {
  sm: "text-sm",
  md: "text-xl",
  lg: "text-3xl",
} as const;

export interface PriceTagProps {
  cents: number;
  size?: keyof typeof sizes;
  /** Hide it in dense lists that show it once elsewhere. */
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
