import { Injectable } from "@nestjs/common";
import type { SearchQuery, SearchResponse } from "@shelfwise/shared";

import type { HardFilterContext } from "./hard-filters.js";
import { parseQuery } from "./parse-query.js";
import { PopularBooksService } from "./popular-books.service.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { withoutIgnored } from "./query-parse/without-ignored.js";
import {
  type CorrectedSearch,
  RELATED_GENRE_BOOKS,
  RelatedGenres,
} from "./related-genres.service.js";
import { SearchRanker } from "./search-ranker.service.js";
import { SearchResultBooks } from "./search-result-books.service.js";
import { correctQuery } from "./spelling.js";
import { SpellingService } from "./spelling.service.js";

type SearchFallbackShelf = NonNullable<SearchResponse["fallback"]>;

/** The zero-result state: popular books that still meet every hard constraint, never relaxed. */
@Injectable()
export class SearchFallback {
  constructor(
    private readonly popular: PopularBooksService,
    private readonly spelling: SpellingService,
    private readonly ranker: SearchRanker,
    private readonly books: SearchResultBooks,
    private readonly relatedGenres: RelatedGenres,
  ) {}

  async build(
    query: SearchQuery,
    parse: QueryParse,
    ctx: HardFilterContext,
    vector: number[] | null,
  ): Promise<SearchFallbackShelf> {
    const [{ relaxedSoftPreferences, productIds }, corrected] = await Promise.all([
      this.popular.zeroResultFallback(parse.hard, parse.soft, ctx),
      this.didYouMean(query, parse),
    ]);
    const [summaries, relatedGenres] = await Promise.all([
      this.books.summaries(productIds),
      this.relatedGenres.find(parse, ctx, vector, corrected),
    ]);
    return {
      relaxedSoftPreferences,
      suggestions: productIds.flatMap((id) => {
        const summary = summaries.get(id);
        return summary ? [summary] : [];
      }),
      didYouMean: corrected && corrected.productIds.length > 0 ? corrected.query : null,
      relatedGenres,
    };
  }

  /** Offered only when the corrected search finds books. */
  private async didYouMean(query: SearchQuery, parse: QueryParse): Promise<CorrectedSearch | null> {
    const freeText = [parse.semanticText, parse.likeText, parse.authorText].join(" ");
    const corrected = correctQuery(query.q, freeText, await this.spelling.vocabulary());
    if (!corrected) return null;
    const correctedParse = withoutIgnored(parseQuery(corrected), query.ignore);
    const { results } = await this.ranker.run(correctedParse);
    return {
      query: corrected,
      semanticText: correctedParse.semanticText,
      genre: correctedParse.hard.genre,
      productIds: results.slice(0, RELATED_GENRE_BOOKS).map((r) => r.edition.id),
    };
  }
}
