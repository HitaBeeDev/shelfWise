import { Injectable } from "@nestjs/common";

import type { HardFilterContext } from "./hard-filters.js";
import { KeywordSearchService } from "./keyword-search.service.js";
import type { LikeBook } from "./like-book.service.js";
import { PopularBooksService } from "./popular-books.service.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { hasParsedIntent, keepVectorHits } from "./relevance-floor.js";
import { VectorSearchService } from "./vector-search.service.js";

export type SearchMode = "keyword" | "vector" | "hybrid";
export type CandidateLists = Record<string, { id: string }[]>;

/** Filters-only queries ("Krimi unter 12 Euro") are ranked by popularity. */
const FILTER_ONLY_LIMIT = 100;
/** "like X": at most this many of X's author's other books get a vote. */
const LIKE_AUTHOR_LIMIT = 10;

const NO_KEYWORD_HITS = {
  fullText: [],
  title: [],
  originalTitle: [],
  translatedTitle: [],
  wholeOtherTitle: [],
  author: [],
  publisher: [],
  series: [],
};

/** The ranked lists that rank fusion votes over, one per signal. */
@Injectable()
export class CandidateListsService {
  constructor(
    private readonly vectors: VectorSearchService,
    private readonly keywords: KeywordSearchService,
    private readonly popular: PopularBooksService,
  ) {}

  async gather(
    parse: QueryParse,
    vector: number[] | null,
    ctx: HardFilterContext,
    mode: SearchMode,
    likeBook: LikeBook | null,
  ): Promise<CandidateLists> {
    const text = keywordText(parse, ctx);
    if (!vector && !text) {
      const ids = await this.popular.popular(parse.hard, ctx, FILTER_ONLY_LIMIT);
      return { popular: ids.map((id) => ({ id })) };
    }
    const useVector = mode !== "keyword" ? vector : null;
    const useKeywords = mode !== "vector" && text;
    // The vector alone misses what X's readers come back for (Circe ranks 193rd next to
    // The Song of Achilles), so X's author's other books get their own vote. A genre vote
    // was tried and dropped (docs/SEARCH.md, "Books like X").
    const like = useVector && likeBook?.authorId && !ctx.authorId ? likeBook : null;
    const [vectorHits, keywordHits, likeAuthor] = await Promise.all([
      useVector ? this.vectors.search(useVector, parse.hard, ctx) : Promise.resolve([]),
      useKeywords ? this.keywords.search(text, parse.hard, ctx) : Promise.resolve(NO_KEYWORD_HITS),
      like && useVector
        ? this.vectors.search(
            useVector,
            parse.hard,
            { ...ctx, authorId: like.authorId },
            LIKE_AUTHOR_LIMIT,
          )
        : Promise.resolve([]),
    ]);
    const keepVector =
      // Single-list eval modes measure each half without the hybrid floor.
      mode !== "hybrid" ||
      keepVectorHits(vectorHits, {
        keywords: Object.values(keywordHits).some((list) => list.length > 0),
        parsed: hasParsedIntent(parse) || Boolean(ctx.authorId) || Boolean(likeBook),
      });
    return { vector: keepVector ? vectorHits : [], ...keywordHits, likeAuthor };
  }
}

/** Unresolved "like X" words still count as keywords ("like Agatha Christie"). */
function keywordText(parse: QueryParse, ctx: HardFilterContext): string {
  return [parse.semanticText, parse.likeText && !ctx.excludeWorkIds?.length ? parse.likeText : ""]
    .filter(Boolean)
    .join(" ");
}
