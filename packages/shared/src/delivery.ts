import { SHIPPING, type ShippingMethod } from "./schemas/checkout";

/*
 * Estimated delivery dates. The caller passes "now" so this can run in the browser: the
 * book page is cached, and a date computed at render time would go stale.
 *
 * Days are Europe/Berlin days whatever the visitor's time zone. Working days skip Germany's
 * nationwide public holidays only; regional and AT/CH holidays aren't counted.
 */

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

function inBerlin(moment: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(berlinParts.formatToParts(moment).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export const berlinDate = (moment: Date): string => inBerlin(moment).date;

/** Works at noon UTC so a daylight-saving change can't move the day. */
export function addDays(date: string, days: number): string {
  const utc = new Date(`${date}T12:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

/** Anonymous Gregorian algorithm (Meeus/Jones/Butcher). */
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

/** 0 returns `date` itself if it is a working day. */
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
  dispatchToday: boolean;
  dispatchDate: string;
  /** Equal to `latest` for express. */
  earliest: string;
  latest: string;
}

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
