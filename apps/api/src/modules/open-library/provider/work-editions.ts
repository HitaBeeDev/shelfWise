import type { ProviderBook, WorkRef } from "../book-provider.js";
import { normalizeResult } from "../normalize.js";
import type { EditionDetails, SearchDoc } from "../normalize/open-library-records.js";

export type WorkEditionEntry = EditionDetails & { key?: string; isbn_13?: string[] };

/** A work's other editions, each through the same rules as a search result. */
export function workEditionBooks(
  entries: readonly WorkEditionEntry[],
  work: WorkRef,
  now: Date,
): ProviderBook[] {
  const books: ProviderBook[] = [];
  for (const entry of entries) {
    // Same shape as a Books API record, so it goes through the same rules.
    const doc: SearchDoc = {
      key: work.workKey,
      title: work.workTitle,
      author_name: work.authors.map((a) => a.name),
      author_key: work.authors.map((a) => a.key ?? ""),
      ...(work.firstPublishedYear !== null && { first_publish_year: work.firstPublishedYear }),
      subject: work.tags,
      editions: {
        docs: [{ key: entry.key ?? "", isbn: entry.isbn_13 ?? [] }],
      },
    };
    const result = normalizeResult(doc, entry, {
      genre: work.genre,
      thisYear: now.getUTCFullYear(),
    });
    if (result.ok) books.push({ ...result.book, tags: work.tags, genre: work.genre });
  }
  return books;
}
