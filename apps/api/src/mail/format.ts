const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/**
 * Integer cents → "12,99 €", exactly like the website's `formatCents` (DECISIONS D2):
 * the same amount must read the same on the page and in the email.
 */
export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}
