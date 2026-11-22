import { authorSortKey, type BookSort } from "@shelfwise/shared";

import type { OrderStatus } from "../../generated/prisma/client.js";

/*
 * ★ The catalog sorts Postgres can't do in one ORDER BY (CHECKLIST 25.4): bestselling
 * (a filtered sum over order lines), author (surname of the first author) and title (A–Z
 * the German way, "Ärger" with "A"). The catalog is a few hundred books, so the service
 * sorts the matching ids here and loads only the page's rows; the list is Redis-cached.
 */

export type MemorySort = Extract<BookSort, "bestselling" | "title" | "author">;
export const isMemorySort = (sort: BookSort): sort is MemorySort =>
  sort === "bestselling" || sort === "title" || sort === "author";

/** Money taken and not given back: authorised-only, cancelled and refunded orders don't count. */
export const SOLD_STATUSES = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"] satisfies OrderStatus[];

const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });

export interface SortRow {
  id: string;
  title: string;
  ratingCount: number;
  /** First credited author's name, or null (an anthology with only editors). */
  firstAuthor: string | null;
  /** Copies sold in the window; only read by `bestselling`. */
  sold: number;
}

/** The ids in sort order, always ending in the id so pages never repeat or skip a book. */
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
