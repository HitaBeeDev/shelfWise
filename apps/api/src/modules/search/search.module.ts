import { Module } from "@nestjs/common";

import { GenresModule } from "../genres/genres.module.js";
import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { SearchEditionsService } from "./editions.service.js";
import { KeywordSearchService } from "./keyword-search.service.js";
import { LiveCandidatesService } from "./live-candidates.js";
import { PopularBooksService } from "./popular-books.service.js";
import { PopularSearchesService } from "./popular-searches.service.js";
import { QueryVectorService } from "./query-vector.service.js";
import { SearchController } from "./search.controller.js";
import { SearchService } from "./search.service.js";
import { SearchCache } from "./search-cache.js";
import { SearchLogService } from "./search-log.service.js";
import { SpellingService } from "./spelling.service.js";
import { SuggestService } from "./suggest.service.js";
import { VectorSearchService } from "./vector-search.service.js";

const SEARCH_SERVICES = [
  LiveCandidatesService,
  QueryVectorService,
  VectorSearchService,
  KeywordSearchService,
  SearchEditionsService,
  PopularBooksService,
  PopularSearchesService,
  SearchService,
  SearchCache,
  SearchLogService,
  SpellingService,
  SuggestService,
];

/**
 * Smart search: query parsing (English and German), hybrid full-text + vector search with hard filters, suggestions, click logging for the search eval.
 *
 * Contract routes: search.*.
 */
@Module({
  imports: [GenresModule, OpenLibraryModule],
  controllers: [SearchController],
  providers: SEARCH_SERVICES,
  exports: SEARCH_SERVICES,
})
export class SearchModule {}
