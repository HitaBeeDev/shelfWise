import type { ShelfEntry, ShelfUpdateInput } from "@shelfwise/shared";

import { text } from "../text";
import { numberOrNull } from "./number-or-null";

/** Only what changed is sent; the API checks the dates. */
export function entryChanges(f: FormData, entry: ShelfEntry): ShelfUpdateInput {
  const fromElsewhere = entry.book === null;
  const next = {
    startedOn: text(f, "startedOn") || null,
    finishedOn: text(f, "finishedOn") || null,
    rating: numberOrNull(text(f, "rating")),
    owned: f.get("owned") === "on",
    notes: text(f, "notes"),
    tags: text(f, "tags")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    ...(fromElsewhere && {
      title: text(f, "title"),
      author: text(f, "author"),
      isbn: text(f, "isbn") || null,
      pages: numberOrNull(text(f, "pages")),
    }),
  };
  const before: Record<string, unknown> = {
    startedOn: entry.startedOn,
    finishedOn: entry.finishedOn,
    rating: entry.rating,
    owned: entry.owned,
    notes: entry.notes ?? "",
    tags: entry.tags,
    title: entry.title,
    author: entry.author,
    isbn: entry.isbn,
    pages: entry.pages,
  };
  return Object.fromEntries(
    Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])),
  );
}
