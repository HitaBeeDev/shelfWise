/**
 * Splits rows into requests under the API's body limit (100 kB): an import of a few
 * thousand books goes in several calls. Each call is safe to repeat (books already on
 * the shelf are only filled in).
 */
export function importBatches<T>(rows: T[], maxBytes = 90_000): T[][] {
  const batches: T[][] = [];
  let batch: T[] = [];
  let size = 0;
  for (const row of rows) {
    const bytes = new TextEncoder().encode(JSON.stringify(row)).length + 1;
    if (batch.length > 0 && size + bytes > maxBytes) {
      batches.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(row);
    size += bytes;
  }
  if (batch.length > 0) batches.push(batch);
  return batches;
}
