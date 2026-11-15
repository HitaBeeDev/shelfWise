/**
 * A valid order number (`SW-YYYY-NNNNNN`, packages/shared) for orders a test inserts
 * directly, derived from the id. The year is 9000–9999, which real numbers (current
 * year) never use, so it can't clash with checkout's; 10⁹ combinations keep test orders
 * from clashing with each other (`orders.number` is unique, and a full run inserts
 * hundreds in parallel: a 6-digit range alone made that likely).
 *
 * Order events carry the number, so a made-up format would fail their schema.
 */
export function testOrderNumber(id: string): string {
  const n = parseInt(id.replace(/-/g, "").slice(-12), 16) % 1_000_000_000;
  const digits = String(n).padStart(9, "0");
  return `SW-9${digits.slice(0, 3)}-${digits.slice(3)}`;
}
