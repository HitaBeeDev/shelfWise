import { Injectable, Logger } from "@nestjs/common";

import { LiveCatalogService } from "../open-library/live-catalog.service.js";
import { OpenLibraryProvider } from "../open-library/open-library.provider.js";
import { isOpenLibraryOutage } from "../open-library/open-library-errors.js";
import { discoveryQueries } from "./discovery-queries.js";
import type { QueryParse } from "./query-parse/parsed-query.js";

/*
 * Open Library's millions of books can't be embedded, so its own search finds a few
 * candidates, which are saved and embedded on the spot and ranked with the shop's books
 * (docs/SEARCH.md "Live candidates"). The limit: meaning can only rank what keyword search
 * found, so a book that fits the mood in other words is only found if already in the shop.
 */

/** Saves Open Library's hits for a query as shop books, so ranking can see them. */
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
        if (isOpenLibraryOutage(error)) {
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
      if (isOpenLibraryOutage(error)) {
        this.log.warn(`ISBN lookup skipped: ${error.message}`);
        return false;
      }
      throw error;
    }
  }
}
