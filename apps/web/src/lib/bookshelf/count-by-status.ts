import { SHELF_STATUSES, type ShelfEntry } from "@shelfwise/shared";

import { ShelfFilter } from "./bookshelf.types";

export function countByStatus(entries: ShelfEntry[]): Record<ShelfFilter, number> {
  const counts = { ALL: entries.length, NONE: 0 } as Record<ShelfFilter, number>;
  for (const s of SHELF_STATUSES) counts[s] = 0;
  for (const e of entries) counts[e.status ?? "NONE"]++;
  return counts;
}
