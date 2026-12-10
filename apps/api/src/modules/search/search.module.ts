import { Module } from "@nestjs/common";

import { GenresModule } from "../genres/genres.module.js";
import { OpenLibraryModule } from "../open-library/open-library.module.js";
import { AuthorResolver } from "./author-resolver.service.js";
import { CandidateListsService } from "./candidate-lists.service.js";
import { SearchEditionsService } from "./editions.service.js";
import { HardConstraintGuard } from "./hard-constraint-guard.service.js";
import { IsbnSearch } from "./isbn-search.service.js";
import { KeywordSearchService } from "./keyword-search.service.js";
import { LikeBookFinder } from "./like-book.service.js";
import { LiveCandidatesService } from "./live-candidates.js";
import { PopularBooksService } from "./popular-books.service.js";
import { PopularSearchesService } from "./popular-searches.service.js";
import { QueryVectorService } from "./query-vector.service.js";
import { RelatedGenres } from "./related-genres.service.js";
import { SearchController } from "./search.controller.js";
import { SearchService } from "./search.service.js";
import { SearchCache } from "./search-cache.js";
import { SearchFallback } from "./search-fallback.service.js";
import { SearchLogService } from "./search-log.service.js";
import { SearchPipeline } from "./search-pipeline.service.js";
import { SearchRanker } from "./search-ranker.service.js";
import { SearchResultBooks } from "./search-result-books.service.js";
import { SpellingService } from "./spelling.service.js";
import { SuggestService } from "./suggest/suggest.service.js";
import { VectorSearchService } from "./vector-search.service.js";

const SEARCH_SERVICES = [
  LiveCandidatesService,
  LikeBookFinder,
  QueryVectorService,
  VectorSearchService,
  KeywordSearchService,
  SearchEditionsService,
  PopularBooksService,
  PopularSearchesService,
  AuthorResolver,
  CandidateListsService,
  HardConstraintGuard,
  SearchRanker,
  SearchResultBooks,
  RelatedGenres,
  SearchFallback,
  IsbnSearch,
  SearchPipeline,
  SearchService,
  SearchCache,
  SearchLogService,
  SpellingService,
  SuggestService,
];

@Module({
  imports: [GenresModule, OpenLibraryModule],
  controllers: [SearchController],
  providers: SEARCH_SERVICES,
  exports: SEARCH_SERVICES,
})
export class SearchModule {}
