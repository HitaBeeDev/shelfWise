const berlinYear = new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", year: "numeric" });

/**
 * The year is the Berlin year, so an order at 00:30 on 1 January belongs to the new year.
 */
export function formatOrderNumber(counter: number, at: Date): string {
  if (!Number.isInteger(counter) || counter < 1 || counter > 999_999) {
    throw new RangeError(`Order counter out of range: ${counter}`);
  }
  return `SW-${berlinYear.format(at)}-${String(counter).padStart(6, "0")}`;
}
