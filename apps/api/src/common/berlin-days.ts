/*
 * Calendar days in Europe/Berlin (the shop's days: the admin's "today", the revenue chart,
 * the order list's date filter), whatever time zone the server runs in. Pure.
 */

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

/** The Berlin calendar day of a moment: `YYYY-MM-DD`. */
export function berlinDate(moment: Date): string {
  return dayFormat.format(moment); // en-CA formats as YYYY-MM-DD
}

/**
 * The moment a Berlin day starts. Midnight is UTC+1 in winter and UTC+2 in summer;
 * clocks change at 02:00/03:00, so midnight always exists exactly once.
 */
export function berlinDayStart(date: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const moment = new Date(`${date}T00:00:00${offset}`);
    if (berlinDate(moment) === date && hourFormat.format(moment) === "00") return moment;
  }
  throw new Error(`Not a calendar date: ${date}`);
}

/** `YYYY-MM-DD` plus `days` (negative goes back). */
export function addDays(date: string, days: number): string {
  const utc = new Date(`${date}T12:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}
