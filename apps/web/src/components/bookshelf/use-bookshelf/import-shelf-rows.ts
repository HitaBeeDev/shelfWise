import type { ShelfImportResult, ShelfImportRow } from "@shelfwise/shared";

import { endpoint } from "@/lib/api/endpoint";
import { importBatches } from "@/lib/bookshelf/import-batches";

/** In batches under the API's body limit; totals added up. Safe to run again. */
export async function importShelfRows(rows: ShelfImportRow[], onProgress?: (done: number) => void) {
  const total: ShelfImportResult = { added: 0, merged: 0, matched: 0, skipped: 0 };
  let done = 0;
  for (const batch of importBatches(rows)) {
    const r = await endpoint("account.bookshelfImport", { body: { rows: batch } });
    total.added += r.added;
    total.merged += r.merged;
    total.matched += r.matched;
    total.skipped += r.skipped;
    done += batch.length;
    onProgress?.(done);
  }
  return total;
}
