import { editionIsbn } from "../normalize/edition-checks.js";
import type { EditionDetails, SearchDoc } from "../normalize/open-library-records.js";
import type { OpenLibraryClient } from "../open-library.client.js";

/** Open Library's own examples batch ~50. */
const BOOKS_BATCH = 50;

/** The Books API's record for each ISBN, batched. A missing ISBN has no entry. */
export async function editionDetails(
  client: OpenLibraryClient,
  isbns: string[],
): Promise<Map<string, EditionDetails>> {
  const found = new Map<string, EditionDetails>();
  for (let i = 0; i < isbns.length; i += BOOKS_BATCH) {
    const batch = isbns.slice(i, i + BOOKS_BATCH);
    const bibkeys = batch.map((isbn) => `ISBN:${isbn}`).join(",");
    const body = (await client.getJson(
      `/api/books?bibkeys=${bibkeys}&format=json&jscmd=details`,
    )) as Record<string, { details?: EditionDetails }> | null;
    for (const isbn of batch) {
      const details = body?.[`ISBN:${isbn}`]?.details;
      if (details) found.set(isbn, details);
    }
  }
  return found;
}

/** The ISBN-13 of each result's edition, once each. */
export function isbnsOf(docs: SearchDoc[]): string[] {
  return [
    ...new Set(
      docs.flatMap((doc) => {
        const edition = doc.editions?.docs?.[0];
        const isbn = edition && editionIsbn(edition);
        return isbn ? [isbn] : [];
      }),
    ),
  ];
}
