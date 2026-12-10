import { Injectable } from "@nestjs/common";
import type { SearchQuery, SearchResultItem } from "@shelfwise/shared";

import { LiveCandidatesService } from "./live-candidates.js";
import { matchReasons } from "./match-reasons.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import type { CachedSearch } from "./search-cache.js";
import { SearchFallback } from "./search-fallback.service.js";
import { interpretation } from "./search-interpretation.js";
import { SearchRanker } from "./search-ranker.service.js";
import { SearchResultBooks } from "./search-result-books.service.js";

/** One uncached search: rank everything, show one page, and fall back when nothing matched. */
@Injectable()
export class SearchPipeline {
  constructor(
    private readonly candidates: LiveCandidatesService,
    private readonly ranker: SearchRanker,
    private readonly books: SearchResultBooks,
    private readonly fallback: SearchFallback,
  ) {}

  async compute(query: SearchQuery, parse: QueryParse): Promise<CachedSearch> {
    // Only on a cache miss, so a repeated search asks Open Library nothing.
    await this.candidates.gather(parse);
    const { author, vector, likeBook, ctx, results } = await this.ranker.run(parse);

    const start = (query.page - 1) * query.limit;
    const page = results.slice(start, start + query.limit);
    const [summaries, series] = await Promise.all([
      this.books.summaries(page.map((r) => r.edition.id)),
      this.books.seriesOf(page.filter((r) => r.ranks.series).map((r) => r.edition.id)),
    ]);
    const items = page.flatMap((result): SearchResultItem[] => {
      const summary = summaries.get(result.edition.id);
      if (!summary) return [];
      return [
        {
          ...summary,
          matchReasons: matchReasons(result, parse, likeBook, series.get(result.edition.id)),
          alsoAvailableIn: result.alsoAvailableIn,
        },
      ];
    });

    const fallback =
      results.length === 0 ? await this.fallback.build(query, parse, ctx, vector) : null;
    return {
      query: query.q,
      interpreted: interpretation(parse, author, likeBook),
      items,
      pageInfo: {
        page: query.page,
        limit: query.limit,
        totalItems: results.length,
        totalPages: Math.ceil(results.length / query.limit),
      },
      fallback,
    };
  }
}
