import type { ShelfStatus } from "@shelfwise/shared";

export const STATUS_BY_SHELF: Record<string, ShelfStatus> = {
  "to-read": "WANT_TO_READ",
  "want-to-read": "WANT_TO_READ",
  "currently-reading": "READING",
  reading: "READING",
  read: "READ",
};

/** What the import says when the file has no recognisable title and author columns. */
export const NO_COLUMNS =
  "No title and author columns found. The first line needs headings such as Title and Author (or book_name and author_name).";

/**
 * Other names for the columns, from simple lists and other tools: a CSV with just a
 * book name and an author name imports too (as books from elsewhere, no status).
 */
export const HEADER_ALIASES: Record<string, string[]> = {
  Title: ["Book Title", "Book Name", "Book", "Name"],
  Author: ["Author Name", "Authors", "Author l-f", "Writer", "By"],
  ISBN13: ["ISBN 13", "EAN"],
  "Number of Pages": ["Pages", "Page Count"],
  "Date Read": ["Finished", "Date Finished", "Finished On"],
  "Date Started": ["Started", "Started On"],
  "Exclusive Shelf": ["Shelf", "Status", "Read Status"],
  "My Rating": ["Rating"],
  "Private Notes": ["Notes"],
  Bookshelves: ["Tags", "Shelves"],
};
