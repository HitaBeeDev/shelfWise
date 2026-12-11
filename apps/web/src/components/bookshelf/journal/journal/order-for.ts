import type { ShelfEntry } from "@shelfwise/shared";

import { type ShelfFilter } from "@/lib/bookshelf/bookshelf.types";

import { day } from "./day";

/**
 * Returns a new array; ties keep the API's order.
 */
export function orderFor(entries: readonly ShelfEntry[], view: ShelfFilter): ShelfEntry[] {
  if (view === "READ") {
    return entries.toSorted((a, b) => {
      if (!a.finishedOn !== !b.finishedOn) return a.finishedOn ? -1 : 1;
      return day(b.finishedOn).localeCompare(day(a.finishedOn));
    });
  }
  if (view === "READING") {
    return entries.toSorted((a, b) => day(b.startedOn).localeCompare(day(a.startedOn)));
  }
  if (view === "WANT_TO_READ") {
    return entries.toSorted((a, b) => b.addedAt.localeCompare(a.addedAt));
  }
  return [...entries];
}
