import { type ShelfEntry } from "@shelfwise/shared";

import { ShelfFilter } from "./bookshelf.types";

export function filterShelf(
  entries: ShelfEntry[],
  { status, tag, query }: { status: ShelfFilter; tag: string | null; query: string },
): ShelfEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter(
    (e) =>
      (status === "ALL" || (status === "NONE" ? e.status === null : e.status === status)) &&
      (tag === null || e.tags.includes(tag)) &&
      (q === "" || `${e.title} ${e.author} ${e.isbn ?? ""}`.toLowerCase().includes(q)),
  );
}
