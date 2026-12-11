import { type ShelfEntry, type ShelfStatus } from "@shelfwise/shared";

import { slashDate } from "./slash-date";
import { toCell } from "./to-cell";

// Export

export const EXCLUSIVE: Record<ShelfStatus, string> = {
  WANT_TO_READ: "to-read",
  READING: "currently-reading",
  READ: "read",
};

export const HEADER = [
  "Title",
  "Author",
  "ISBN13",
  "My Rating",
  "Number of Pages",
  "Date Started",
  "Date Read",
  "Date Added",
  "Bookshelves",
  "Exclusive Shelf",
  "Private Notes",
  "Owned Copies",
  "Current Page",
] as const;

/** The whole shelf as CSV, in Goodreads' column names (plus Date Started, Current Page). */
export function shelfToCsv(entries: ShelfEntry[]): string {
  const lines = entries.map((e) => [
    e.title,
    e.author,
    e.isbn ?? "",
    String(e.rating ?? 0),
    e.pages === null ? "" : String(e.pages),
    slashDate(e.startedOn),
    slashDate(e.finishedOn),
    slashDate(e.addedAt.slice(0, 10)),
    e.tags.join(", "),
    e.status ? EXCLUSIVE[e.status] : "",
    e.notes ?? "",
    e.owned || e.bought ? "1" : "0",
    e.currentPage === null ? "" : String(e.currentPage),
  ]);
  return [[...HEADER], ...lines].map((cells) => cells.map(toCell).join(",")).join("\r\n") + "\r\n";
}
