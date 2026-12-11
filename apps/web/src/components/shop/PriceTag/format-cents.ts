export const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/**
 * The only money formatter in the app (DECISIONS D2). Takes integer cents, gross.
 * Exported for totals in tables and order summaries, which still render through here.
 */
export function formatCents(cents: number): string {
  return euro.format(cents / 100);
}
