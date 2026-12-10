import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { isbnFromQuery, type SearchQuery, type SearchResponse } from "@shelfwise/shared";

import { IsbnSearch } from "./isbn-search.service.js";
import { parseQuery } from "./parse-query.js";
import { withoutIgnored } from "./query-parse/without-ignored.js";
import { SearchCache, searchCacheKey } from "./search-cache.js";
import { SearchLogService } from "./search-log.service.js";
import { SearchPipeline } from "./search-pipeline.service.js";

/**
 * Parses the query into hard constraints and free text and serves the ranked page from
 * cache when another wording already ran. The `searchId` is never cached, so click
 * tracking stays per search.
 */
@Injectable()
export class SearchService {
  constructor(
    private readonly isbnSearch: IsbnSearch,
    private readonly pipeline: SearchPipeline,
    private readonly cache: SearchCache,
    private readonly searchLog: SearchLogService,
  ) {}

  async search(query: SearchQuery): Promise<SearchResponse> {
    const started = performance.now();
    const isbn = isbnFromQuery(query.q);
    if (isbn) {
      // Logged like any search so missing ISBNs show up in search insights.
      const response = { searchId: randomUUID(), ...(await this.isbnSearch.find(query, isbn)) };
      await this.searchLog.record(response, performance.now() - started);
      return response;
    }
    const parse = withoutIgnored(parseQuery(query.q), query.ignore);
    const key = searchCacheKey(parse, query);
    const cached = await this.cache.get(key);
    let response: SearchResponse;
    if (cached) {
      // Another wording of the same search: echo what this request typed.
      response = { searchId: randomUUID(), ...cached, query: query.q };
    } else {
      const result = await this.pipeline.compute(query, parse);
      await this.cache.set(key, result);
      response = { searchId: randomUUID(), ...result };
    }
    // Cache hits are logged too: they're searches people made.
    await this.searchLog.record(response, performance.now() - started);
    return response;
  }
}
