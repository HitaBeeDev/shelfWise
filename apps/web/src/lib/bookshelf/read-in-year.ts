import { type ShelfEntry } from "@shelfwise/shared";

/** Books finished in a calendar year (status Read with a finish date in it). */
export function readInYear(entries: ShelfEntry[], year: number): number {
  const prefix = `${year}-`;
  return entries.filter((e) => e.status === "READ" && e.finishedOn?.startsWith(prefix)).length;
}
