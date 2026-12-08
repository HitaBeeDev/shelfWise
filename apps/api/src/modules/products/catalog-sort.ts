import { authorSortKey, type BookSort } from "@shelfwise/shared";

import type { OrderStatus } from "../../generated/prisma/client.js";

/*
 * Sorts Postgres can't do in one ORDER BY. The catalog is a few hundred books, so ids are
 * sorted here and only the page's rows are loaded.
 */

export type MemorySort = Extract<BookSort, "bestselling" | "title" | "author">;
export const isMemorySort = (sort: BookSort): sort is MemorySort =>
  sort === "bestselling" || sort === "title" || sort === "author";

export const SOLD_STATUSES = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] satisfies OrderStatus[];

const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });

export interface SortRow {
  id: string;
  title: string;
  ratingCount: number;
  /** Null for an anthology with only editors. */
  firstAuthor: string | null;
  sold: number;
}

/** Always ends with the id so pages never repeat or skip a book. */
export function sortIds(rows: SortRow[], sort: MemorySort): string[] {
  const byId = (a: SortRow, b: SortRow) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const compare: Record<MemorySort, (a: SortRow, b: SortRow) => number> = {
    bestselling: (a, b) => b.sold - a.sold || b.ratingCount - a.ratingCount || byId(a, b),
    title: (a, b) => collator.compare(a.title, b.title) || byId(a, b),
    author: (a, b) => {
      if (a.firstAuthor === null || b.firstAuthor === null) {
        if (a.firstAuthor !== b.firstAuthor) return a.firstAuthor === null ? 1 : -1;
      } else {
        const diff = collator.compare(authorSortKey(a.firstAuthor), authorSortKey(b.firstAuthor));
        if (diff) return diff;
      }
      return collator.compare(a.title, b.title) || byId(a, b);
    },
  };
  return [...rows].sort(compare[sort]).map((row) => row.id);
}
