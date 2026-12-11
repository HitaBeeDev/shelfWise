import type { ShelfStatus } from "@shelfwise/shared";

import { text } from "../text";

/** The add-book form's fields as a new shelf entry; blanks become null. */
export function newEntryFromForm(f: FormData) {
  const status = text(f, "status");
  return {
    title: text(f, "title"),
    author: text(f, "author"),
    isbn: text(f, "isbn") || null,
    pages: text(f, "pages") ? Number(text(f, "pages")) : null,
    status: status ? (status as ShelfStatus) : null,
    owned: f.get("owned") === "on",
  };
}
