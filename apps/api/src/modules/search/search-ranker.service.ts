import { Injectable } from "@nestjs/common";

import { AuthorResolver } from "./author-resolver.service.js";
import { CandidateListsService, type SearchMode } from "./candidate-lists.service.js";
import { SearchEditionsService } from "./editions.service.js";
import { groupByWork } from "./group-by-work.js";
import { HardConstraintGuard } from "./hard-constraint-guard.service.js";
import type { HardFilterContext } from "./hard-filters.js";
import { parseQuery } from "./parse-query.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { QueryVectorService } from "./query-vector.service.js";
import { reciprocalRankFusion } from "./rank-fusion.js";
import { rerank } from "./rerank.js";

/**
 * Resolves "by X" and "like X", runs vector and keyword searches on the same filters,
 * fuses them, keeps one edition per work, reranks, and re-checks every result against
 * the hard constraints.
 */
@Injectable()
export class SearchRanker {
  constructor(
    private readonly authors: AuthorResolver,
    private readonly queryVectors: QueryVectorService,
    private readonly lists: CandidateListsService,
    private readonly editions: SearchEditionsService,
    private readonly guard: HardConstraintGuard,
  ) {}

  async run(parse: QueryParse, mode: SearchMode = "hybrid") {
    const author = parse.authorText ? await this.authors.resolve(parse.authorText) : null;
    const { vector, likeBook, excludeWorkIds } = await this.queryVectors.build(parse);
    const ctx: HardFilterContext = { authorId: author?.id ?? null, excludeWorkIds };
    const fused = reciprocalRankFusion(await this.lists.gather(parse, vector, ctx, mode, likeBook));
    const { matched, editionsByWork } = await this.editions.load(fused.map((h) => h.id));
    const ranked = rerank(groupByWork(fused, matched, editionsByWork), parse.soft);
    const results = await this.guard.check(ranked, parse, ctx);
    return { author, vector, likeBook, ctx, results };
  }

  /**
   * For `pnpm search:eval`: the full ranked list for one mode, without cache, logging or
   * paging. Modes differ only in their candidate lists.
   */
  async rankForEval(q: string, mode: SearchMode) {
    const parse = parseQuery(q);
    const { results, ctx } = await this.run(parse, mode);
    return { ranked: results, hard: parse.hard, ctx };
  }
}
