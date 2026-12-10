import { berlinDate } from "../../../common/berlin-days.js";
import type { Prisma } from "../../../generated/prisma/client.js";

/** Collections start and end on Berlin calendar days. */
export function berlinToday(now = new Date()): string {
  return berlinDate(now);
}

export const toDay = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;
export const fromDay = (day: string) => (day ? new Date(`${day}T00:00:00Z`) : null);

export function isLive(c: { startsOn: Date | null; endsOn: Date | null }, day: string): boolean {
  const start = toDay(c.startsOn);
  const end = toDay(c.endsOn);
  return (!start || start <= day) && (!end || day <= end);
}

export const liveWhere = (day: string): Prisma.CollectionWhereInput => {
  const d = fromDay(day)!;
  return {
    AND: [
      { OR: [{ startsOn: null }, { startsOn: { lte: d } }] },
      { OR: [{ endsOn: null }, { endsOn: { gte: d } }] },
    ],
  };
};
