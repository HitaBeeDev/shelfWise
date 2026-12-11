/** `YYYY-MM-DD` is a Berlin calendar day: read it as a local date, not as UTC midnight. */
export function parseDay(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, m! - 1, d);
}
