import type { ProviderPage } from "../book-provider.js";
import { type DiscoveryQuery, searchParams } from "../queries.js";
import { DISCOVER_SHELVES, selfPublished } from "../search-query/discover-shelves.js";
import { carriesAny } from "../search-query/subjects.js";
import { editionDetails, isbnsOf } from "./books-api.js";
import { hash, KEY } from "./cache-policy.js";
import { dealRoundRobin } from "./discover-deal.js";
import type { OpenLibrarySearchPages } from "./search-pages.service.js";

/**
 * The Discover mix (D11): the six DISCOVER_SHELVES searched at once (each a page of
 * `perShelf`), their editions' records in **one** Books API call, then dealt round-robin,
 * one book per author per page. Seven requests for a page nobody has seen, then cached.
 * `total` is null: works may sit on two shelves, so there is no single honest count; the
 * shallowest shelf's depth bounds the pages.
 */
export function discoverMix(
  pages: OpenLibrarySearchPages,
  base: Omit<DiscoveryQuery, "genre" | "subjects" | "page" | "limit">,
  page: number,
  perShelf: number,
  now: Date,
): { key: string; load: () => Promise<ProviderPage & { shelfTotals: number[] }> } {
  const shelves = DISCOVER_SHELVES.map((shelf) => {
    const params = searchParams(
      {
        ...base,
        subjects: shelf.subjects,
        ...(shelf.without && { excludeSubjects: shelf.without }),
        page,
        limit: perShelf,
      },
      now,
    );
    params.sort();
    return params;
  });
  const key = `${KEY}:discover:${hash(shelves.map((p) => p.toString()).join("|"))}`;
  const load = async () => {
    const bodies = await Promise.all(shelves.map((params) => pages.searchDocs(params)));
    // Each shelf leaves out works that belong on another (romance on the crime shelf).
    const docs = bodies.map((b, i) =>
      b.docs.filter((doc) => !carriesAny(doc.subject, DISCOVER_SHELVES[i]!.exclude)),
    );
    const details = await editionDetails(pages.client, docs.flatMap(isbnsOf));
    const normalized = docs.map((d) =>
      pages.normalizePage(d, details, { language: base.language, genre: null }, now),
    );
    const queues = normalized.map((p) => p.books.filter((b) => !selfPublished(b.publisher)));
    return {
      total: 0,
      books: dealRoundRobin(queues),
      rejected: normalized.flatMap((p) => p.rejected),
      shelfTotals: bodies.map((b) => b.numFound),
    };
  };
  return { key, load };
}
