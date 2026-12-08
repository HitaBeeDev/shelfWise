import { Injectable, Logger } from "@nestjs/common";

import { LiveCatalogService } from "../open-library/live-catalog.service.js";
import { OpenLibraryUnavailableError } from "../open-library/open-library.client.js";
import { OpenLibraryProvider } from "../open-library/open-library.provider.js";
import type { DiscoveryQuery } from "../open-library/queries.js";
import { OpenLibraryBusyError } from "../open-library/rate-limit.js";
import type { QueryParse } from "./parse-query.js";

/*
 * Open Library's millions of books can't be embedded, so its own search finds a few
 * candidates, which are saved and embedded on the spot and ranked with the shop's books
 * (docs/SEARCH.md "Live candidates"). The limit: meaning can only rank what keyword search
 * found, so a book that fits the mood in other words is only found if already in the shop.
 */

/** One page, and one Books API batch. */
export const CANDIDATES_PER_QUERY = 24;
const LIKE_LOOKUP = 3;

/** Words that carry no meaning for Open Library's keyword index. */
const STOP = new Set(
  "a an the of in on for with and or to by about set some something book books novel roman ein eine einen der die das und oder mit von für über im in buch bücher etwas".split(
    " ",
  ),
);

/** At most two, so at most four requests. */
export function discoveryQueries(parse: QueryParse): DiscoveryQuery[] {
  const { hard } = parse;
  const shared = {
    ...(hard.language && { language: hard.language }),
    ...(hard.publishedYearMin !== undefined && { firstPublishedFrom: hard.publishedYearMin }),
    ...(hard.publishedYearMax !== undefined && { firstPublishedTo: hard.publishedYearMax }),
    sort: "popular" as const,
    page: 1,
  };
  const queries: DiscoveryQuery[] = [];
  if (parse.likeText) {
    queries.push({ ...shared, title: parse.likeText, limit: LIKE_LOOKUP });
  }
  if (parse.authorText) {
    queries.push({ ...shared, author: parse.authorText, limit: CANDIDATES_PER_QUERY });
  } else {
    const words = parse.semanticText
      .toLowerCase()
      .split(/[^\p{L}\p{N}'-]+/u)
      .filter((w) => w.length > 1 && !STOP.has(w));
    if (words.length > 0) {
      queries.push({ ...shared, text: words.join(" "), limit: CANDIDATES_PER_QUERY });
    }
  }
  // So the ranking has candidates even when the words match no title or subject.
  if (hard.genre && queries.length < 2) {
    queries.push({ ...shared, genre: hard.genre, limit: CANDIDATES_PER_QUERY });
  }
  return queries.slice(0, 2);
}

@Injectable()
export class LiveCandidatesService {
  private readonly log = new Logger("LiveCandidates");

  constructor(
    private readonly provider: OpenLibraryProvider,
    private readonly live: LiveCatalogService,
  ) {}

  get enabled(): boolean {
    return this.live.enabled;
  }

  /**
   * Never fails the search: with Open Library busy or down it uses the shop's books only.
   */
  async gather(parse: QueryParse): Promise<number> {
    if (!this.live.enabled) return 0;
    let saved = 0;
    for (const query of discoveryQueries(parse)) {
      try {
        const page = await this.provider.search(query);
        saved += (await this.live.save(page.books, { embedNow: true })).filter(Boolean).length;
      } catch (error) {
        if (error instanceof OpenLibraryUnavailableError || error instanceof OpenLibraryBusyError) {
          this.log.warn(`Searching the shop's own books only: ${error.message}`);
          break;
        }
        throw error;
      }
    }
    return saved;
  }

  async byIsbn(isbn: string): Promise<boolean> {
    if (!this.live.enabled) return false;
    try {
      const book = await this.provider.byIsbn(isbn);
      return book ? (await this.live.save([book], { embedNow: true }))[0] !== null : false;
    } catch (error) {
      if (error instanceof OpenLibraryUnavailableError || error instanceof OpenLibraryBusyError) {
        this.log.warn(`ISBN lookup skipped: ${error.message}`);
        return false;
      }
      throw error;
    }
  }
}
