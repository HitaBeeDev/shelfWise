import { Module } from "@nestjs/common";

import { KeywordSearchService } from "./keyword-search.service.js";
import { QueryVectorService } from "./query-vector.service.js";
import { VectorSearchService } from "./vector-search.service.js";

/**
 * Smart search: query parsing (English and German), hybrid full-text + vector search with hard filters, suggestions, click logging for the search eval.
 *
 * Contract routes: search.*.
 */
@Module({
  providers: [QueryVectorService, VectorSearchService, KeywordSearchService],
  exports: [QueryVectorService, VectorSearchService, KeywordSearchService],
})
export class SearchModule {}
