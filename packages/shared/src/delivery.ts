import { SHIPPING, type ShippingMethod } from "./schemas/checkout";

/*
 * ★ Estimated delivery dates: one rule for the book page (and later search results and
 * checkout). Pure: the caller passes "now", so it can run in the browser (the page is
 * cached, a date baked in at render time would go stale) and in tests.
 *
 * Days are the shop's days in Europe/Berlin, whatever time zone the visitor is in.
 * Orders placed on a working day before the cutoff are dispatched that day, later ones the
 * next working day. Working days are Monday to Friday without Germany's nationwide public
 * holidays; regional ones (e.g. Epiphany in Bavaria) aren't counted, nor are AT/CH ones.
 */

/** Orders before 14:00 Berlin time on a working day are dispatched the same day. */
export const DISPATCH_CUTOFF_HOUR = 14;

const TIME_ZONE = "Europe/Berlin";

const berlinParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

/** The Berlin calendar day (`YYYY-MM-DD`) and hour of a moment. */
function inBerlin(moment: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(berlinParts.formatToParts(moment).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/** The shop's calendar day (`YYYY-MM-DD`, Europe/Berlin) of a moment. */
export const berlinDate = (moment: Date): string => inBerlin(moment).date;

/** `YYYY-MM-DD` plus `days`. Noon UTC, so no daylight-saving edge can move the day. */
export function addDays(date: string, days: number): string {
  const utc = new Date(`${date}T12:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

/** Easter Sunday (Gregorian), anonymous algorithm (Meeus/Jones/Butcher). */
function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const holidayCache = new Map<number, Set<string>>();

/** Germany's nationwide public holidays of a year, as `YYYY-MM-DD`. */
export function germanPublicHolidays(year: number): Set<string> {
  let holidays = holidayCache.get(year);
  if (!holidays) {
    const easter = easterSunday(year);
    holidays = new Set([
      `${year}-01-01`, // Neujahr
      addDays(easter, -2), // Karfreitag
      addDays(easter, 1), // Ostermontag
      `${year}-05-01`, // Tag der Arbeit
      addDays(easter, 39), // Christi Himmelfahrt
      addDays(easter, 50), // Pfingstmontag
      `${year}-10-03`, // Tag der Deutschen Einheit
      `${year}-12-25`,
      `${year}-12-26`,
    ]);
    holidayCache.set(year, holidays);
  }
  return holidays;
}

export function isWorkingDay(date: string): boolean {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (weekday === 0 || weekday === 6) return false;
  return !germanPublicHolidays(Number(date.slice(0, 4))).has(date);
}

/** The `count`-th working day after `date` (0 = `date` itself if it is one). */
function addWorkingDays(date: string, count: number): string {
  let day = date;
  while (!isWorkingDay(day)) day = addDays(day, 1);
  for (let left = count; left > 0;) {
    day = addDays(day, 1);
    if (isWorkingDay(day)) left--;
  }
  return day;
}

export interface DeliveryEstimate {
  /** True while an order placed now still goes out today (working day, before the cutoff). */
  dispatchToday: boolean;
  /** The working day the order is dispatched, `YYYY-MM-DD`. */
  dispatchDate: string;
  /** Earliest and latest arrival, `YYYY-MM-DD` (equal for express). */
  earliest: string;
  latest: string;
}

/** When a book in stock, ordered at `now` with `method`, should arrive. */
export function deliveryEstimate(now: Date, method: ShippingMethod): DeliveryEstimate {
  const { date, hour } = inBerlin(now);
  const dispatchToday = isWorkingDay(date) && hour < DISPATCH_CUTOFF_HOUR;
  const dispatchDate = dispatchToday ? date : addWorkingDays(addDays(date, 1), 0);
  const { min, max } = SHIPPING[method].workingDays;
  return {
    dispatchToday,
    dispatchDate,
    earliest: addWorkingDays(dispatchDate, min),
    latest: addWorkingDays(dispatchDate, max),
  };
}
