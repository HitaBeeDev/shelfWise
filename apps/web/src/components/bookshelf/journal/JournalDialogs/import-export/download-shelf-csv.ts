import type { ShelfEntry } from "@shelfwise/shared";

import { shelfToCsv } from "@/lib/bookshelf/shelf-to-csv";

/** In Goodreads' columns, so the file opens in other tools too. */
export function downloadShelfCsv(entries: ShelfEntry[]) {
  const blob = new Blob([shelfToCsv(entries)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `shelfwise-bookshelf-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
