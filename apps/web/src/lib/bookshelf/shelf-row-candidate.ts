import { shelfImportRowSchema } from "@shelfwise/shared";

import { importDate } from "./import-date";
import { importInt } from "./import-int";
import { isbnCell } from "./isbn-cell";
import { STATUS_BY_SHELF } from "./shelf-import.constants";

/** One CSV row as an import row; `get` reads a column by its Goodreads name. */
export function shelfRowCandidate(get: (name: string) => string) {
  const shelf = get("Exclusive Shelf").toLowerCase();
  const status = STATUS_BY_SHELF[shelf] ?? null;
  const isbn = [get("ISBN13"), get("ISBN")].map(isbnCell).find((v) => v !== "") ?? null;
  const rating = importInt(get("My Rating"));
  let startedOn = importDate(get("Date Started"));
  const finishedOn = importDate(get("Date Read"));
  if (startedOn && finishedOn && startedOn > finishedOn) startedOn = null;
  const pages = importInt(get("Number of Pages"));
  const owned = (importInt(get("Owned Copies")) ?? 0) > 0;
  const tags = get("Bookshelves")
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t !== "" && !(t.toLowerCase() in STATUS_BY_SHELF));
  return {
    title: get("Title"),
    // Goodreads: "Author" is the first author; "Author l-f" and "Additional Authors" exist too.
    author: get("Author"),
    isbn: isbn && shelfImportRowSchema.shape.isbn.safeParse(isbn).success ? isbn : null,
    pages: pages && pages > 0 && pages <= 20_000 ? pages : null,
    status,
    owned,
    startedOn,
    finishedOn,
    rating: rating && rating >= 1 && rating <= 5 ? rating : null,
    notes: get("Private Notes") || null,
    tags: tags.slice(0, 10),
  };
}
