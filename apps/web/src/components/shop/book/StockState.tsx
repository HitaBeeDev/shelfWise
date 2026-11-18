import { cn } from "@/lib/utils";

export type Availability =
  "IN_STOCK" | "LOW_STOCK" | "LAST_COPIES" | "TEMPORARILY_UNAVAILABLE" | "OUT_OF_PRINT";

/**
 * ★ What the book page says about an edition (CHECKLIST 25.1). 0 stock is "Temporarily
 * unavailable" (more are coming: back-in-stock requests welcome) unless staff marked the
 * edition out of print, then it won't come back. Out of print with copies left: the last ones.
 */
export function availability(stock: number, outOfPrint: boolean): Availability {
  if (stock === 0) return outOfPrint ? "OUT_OF_PRINT" : "TEMPORARILY_UNAVAILABLE";
  if (outOfPrint) return "LAST_COPIES";
  return stock <= 3 ? "LOW_STOCK" : "IN_STOCK";
}

/** The label on the disabled buy button when nothing can be bought. */
export const UNAVAILABLE_LABEL = {
  TEMPORARILY_UNAVAILABLE: "Temporarily unavailable",
  OUT_OF_PRINT: "Out of print",
} as const;

/** The state with a coloured dot (not colour alone: text too). */
export function StockState({
  stock,
  outOfPrint = false,
  className,
}: {
  stock: number;
  outOfPrint?: boolean;
  className?: string;
}) {
  const state = availability(stock, outOfPrint);
  const { label, tone, text } = {
    IN_STOCK: { label: "In stock", tone: "bg-success", text: "text-success" },
    LOW_STOCK: { label: `Only ${stock} left`, tone: "bg-warning", text: "text-warning" },
    LAST_COPIES: {
      label: stock === 1 ? "Out of print: the last copy" : `Out of print: last ${stock} copies`,
      tone: "bg-warning",
      text: "text-warning",
    },
    TEMPORARILY_UNAVAILABLE: {
      label: UNAVAILABLE_LABEL.TEMPORARILY_UNAVAILABLE,
      tone: "bg-warning",
      text: "text-warning",
    },
    OUT_OF_PRINT: { label: UNAVAILABLE_LABEL.OUT_OF_PRINT, tone: "bg-danger", text: "text-danger" },
  }[state];

  return (
    <p className={cn("flex items-center gap-2 text-sm font-medium", text, className)}>
      <span aria-hidden className={cn("size-2 rounded-full", tone)} />
      {label}
    </p>
  );
}
