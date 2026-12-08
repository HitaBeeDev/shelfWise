/* The shop's calendar days are Europe/Berlin days, whatever time zone the server runs in. */

const TIME_ZONE = "Europe/Berlin";

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const hourFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

export function berlinDate(moment: Date): string {
  return dayFormat.format(moment); // en-CA formats as YYYY-MM-DD
}

/**
 * Midnight is UTC+1 in winter and UTC+2 in summer. Clocks change at 02:00/03:00, so
 * midnight always exists exactly once.
 */
export function berlinDayStart(date: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const moment = new Date(`${date}T00:00:00${offset}`);
    if (berlinDate(moment) === date && hourFormat.format(moment) === "00") return moment;
  }
  throw new Error(`Not a calendar date: ${date}`);
}

export function addDays(date: string, days: number): string {
  const utc = new Date(`${date}T12:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}
