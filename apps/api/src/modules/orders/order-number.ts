const berlinYear = new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", year: "numeric" });

/**
 * `SW-2026-000123` (CHECKLIST 14.4): what customers read out on the phone, never the
 * database id. The year is the order's year in Berlin (an order at 00:30 on 1 January is
 * the new year's); the counter is the `order_number_seq` sequence. Pure.
 */
export function formatOrderNumber(counter: number, at: Date): string {
  if (!Number.isInteger(counter) || counter < 1 || counter > 999_999) {
    throw new RangeError(`Order counter out of range: ${counter}`);
  }
  return `SW-${berlinYear.format(at)}-${String(counter).padStart(6, "0")}`;
}
