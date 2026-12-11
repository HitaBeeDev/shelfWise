/** In the shop's time zone (Berlin). */
export function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }).slice(0, 7);
}
