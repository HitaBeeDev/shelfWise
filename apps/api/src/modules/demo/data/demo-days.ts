import { berlinDate } from "@shelfwise/shared";

const DAY_MS = 86_400_000;

export const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

/** A `date` column's value for that Berlin day. */
export const dateOnly = (at: Date) => new Date(`${berlinDate(at)}T00:00:00Z`);

/**
 * `count` finish dates between 1 January and today, oldest first, so the books count
 * towards this year's goal even when the year has only just begun.
 */
export function finishedThisYear(now: Date, count: number): Date[] {
  const today = dateOnly(now).getTime();
  const newYear = Date.UTC(new Date(today).getUTCFullYear(), 0, 1);
  const elapsedDays = (today - newYear) / DAY_MS;
  return Array.from(
    { length: count },
    (_, i) => new Date(newYear + Math.floor((elapsedDays * (i + 1)) / (count + 1)) * DAY_MS),
  );
}
