import { T } from "@/i18n/client/T";
import { cn } from "@/lib/utils";

/** Only what changes a decision: plenty in stock is the norm here, so it says nothing. */
export function StockNote({ stock }: { stock: number }) {
  if (stock > 3) return null;
  return (
    <p className={cn("text-xs font-medium", stock === 0 ? "text-ink-muted" : "text-warning")}>
      {stock === 0 ? <T k="stock.out" /> : <T k="stock.few" vars={{ count: stock }} />}
    </p>
  );
}
