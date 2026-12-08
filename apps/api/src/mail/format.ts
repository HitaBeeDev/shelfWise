const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/**
 * Must match the website's `formatCents` so an amount reads the same on the page and in
 * the email.
 */
export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}
