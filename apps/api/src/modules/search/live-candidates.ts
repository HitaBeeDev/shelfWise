import { Injectable, Logger } from "@nestjs/common";

import { LiveCatalogService } from "../open-library/live-catalog.service.js";
import { OpenLibraryUnavailableError } from "../open-library/open-library.client.js";
import { OpenLibraryProvider } from "../open-library/open-library.provider.js";
import type { DiscoveryQuery } from "../open-library/queries.js";
import { OpenLibraryBusyError } from "../open-library/rate-limit.js";
import type { QueryParse } from "./parse-query.js";

/*
 * ★ Candidate-based search over Open Library (docs/SEARCH.md "Live candidates").
 *
 * The shop can't embed Open Library's millions of books, so smart search works in two
 * steps: Open Library's own search finds a small set of candidates for what the shopper
 * asked (an author, a title, their words, a genre in a language and years), those are
 * saved and embedded on the spot, and the existing hybrid ranking (full text + vectors +
 * hard filters + rerank) orders them together with the books already in the shop.
 *
 * The limit this sets: meaning can only rank what keyword search found. "A cozy mystery
 * set in winter" finds winter mysteries whose subjects or titles say so; a book that fits
 * the mood but is described in other words is found only if it was already in the shop.
 */

/** Candidates per discovery query: a page, and one Books API batch. */
export const CANDIDATES_PER_QUERY = 24;
/** "Like X": X itself, so its embedding can be the query; a few hits to pick from. */
const LIKE_LOOKUP = 3;

/** Words that carry no meaning for Open Library's keyword index. */
const STOP = new Set(
  "a an the of in on for with and or to by about set some something book books novel roman ein eine einen der die das und oder mit von für über im in buch bücher etwas".split(
    " ",
  ),
);

/** The Open Library queries for a parsed search: at most two, so four requests at most. */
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
  // A genre ("Krimi", "fantasy") brings that shelf's recent books, so the shop's ranking
  // has candidates even when the words match no title or subject.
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
   * Saves Open Library's candidates for this search as shop books, embedded, so the
   * ranking that follows includes them. Never fails the search: Open Library busy or down
   * leaves the search to the books the shop has.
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

  /** The edition with this ISBN saved as a shop book, if Open Library has a sellable one. */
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
