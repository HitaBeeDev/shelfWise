import { Injectable, Logger } from "@nestjs/common";

import type { ProviderBook, ProviderPage } from "../book-provider.js";
import { normalizeResult } from "../normalize.js";
import { editionIsbn } from "../normalize/edition-checks.js";
import type { EditionDetails, SearchDoc } from "../normalize/open-library-records.js";
import { OpenLibraryClient } from "../open-library.client.js";
import type { DiscoveryQuery } from "../queries.js";
import { editionDetails, isbnsOf } from "./books-api.js";

export type NormalizedPage = Omit<ProviderPage, "total">;

/**
 * Two requests per page of results, never one per book: the search, then one batched
 * Books API call for the editions' own records, which the search index doesn't hold.
 */
@Injectable()
export class OpenLibrarySearchPages {
  private readonly log = new Logger("OpenLibraryProvider");

  constructor(readonly client: OpenLibraryClient) {}

  /** One search page → normalized books: the search, then one Books API call per 50. */
  async fetchPage(
    params: URLSearchParams,
    query: DiscoveryQuery,
    now: Date,
  ): Promise<ProviderPage> {
    const { numFound, docs } = await this.searchDocs(params);
    const details = await editionDetails(this.client, isbnsOf(docs));
    const page = this.normalizePage(
      docs,
      details,
      { language: query.language, genre: query.genre ?? null },
      now,
    );
    return { total: numFound, ...page };
  }

  async searchDocs(params: URLSearchParams): Promise<{ numFound: number; docs: SearchDoc[] }> {
    const body = (await this.client.getJson(`/search.json?${params.toString()}`)) as {
      numFound?: number;
      docs?: SearchDoc[];
    } | null;
    return { numFound: body?.numFound ?? 0, docs: body?.docs ?? [] };
  }

  /** The quality rules over a page of results, and one edition per work. */
  normalizePage(
    docs: SearchDoc[],
    details: Map<string, EditionDetails>,
    options: { language: DiscoveryQuery["language"]; genre: string | null },
    now: Date,
  ): NormalizedPage {
    const books: ProviderBook[] = [];
    const rejected: ProviderPage["rejected"] = [];
    const seen = new Set<string>();
    for (const doc of docs) {
      const edition = doc.editions?.docs?.[0];
      const isbn = edition && editionIsbn(edition);
      const result = normalizeResult(doc, isbn ? details.get(isbn) : undefined, {
        ...(options.language && { language: options.language }),
        genre: options.genre,
        thisYear: now.getUTCFullYear(),
      });
      const workKey = doc.key?.replace("/works/", "") ?? "?";
      if (!result.ok) {
        rejected.push({ workKey, title: doc.title ?? "", reason: result.reason });
      } else if (seen.has(result.book.workKey) || seen.has(result.book.isbn)) {
        rejected.push({ workKey, title: doc.title ?? "", reason: "duplicate" });
      } else {
        seen.add(result.book.workKey).add(result.book.isbn);
        books.push(result.book);
      }
    }
    if (rejected.length > 0) {
      this.log.debug(
        `${rejected.length}/${docs.length} dropped: ${rejected.map((r) => `${r.title} (${r.reason})`).join("; ")}`,
      );
    }
    return { books, rejected };
  }
}
