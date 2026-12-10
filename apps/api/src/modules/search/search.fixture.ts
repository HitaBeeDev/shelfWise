import { searchQuerySchema } from "@shelfwise/shared";

import type { PrismaService } from "../../prisma/prisma.service.js";
import type { GenresService } from "../genres/genres.service.js";
import { AuthorResolver } from "./author-resolver.service.js";
import { CandidateListsService } from "./candidate-lists.service.js";
import type { SearchEditionsService } from "./editions.service.js";
import { HardConstraintGuard } from "./hard-constraint-guard.service.js";
import { IsbnSearch } from "./isbn-search.service.js";
import type { KeywordSearchService } from "./keyword-search.service.js";
import type { LiveCandidatesService } from "./live-candidates.js";
import type { PopularBooksService } from "./popular-books.service.js";
import type { QueryVectorService } from "./query-vector.service.js";
import { RelatedGenres } from "./related-genres.service.js";
import { SearchService } from "./search.service.js";
import type { SearchCache } from "./search-cache.js";
import { SearchFallback } from "./search-fallback.service.js";
import type { SearchLogService } from "./search-log.service.js";
import { type SearchMocks, searchMocks } from "./search-mocks.fixture.js";
import { SearchPipeline } from "./search-pipeline.service.js";
import { SearchRanker } from "./search-ranker.service.js";
import { SearchResultBooks } from "./search-result-books.service.js";
import type { SpellingService } from "./spelling.service.js";
import type { VectorSearchService } from "./vector-search.service.js";

/** The real search pipeline over mocked storage, reset before every test. */
export interface SearchHarness extends SearchMocks {
  search: (q: string, extra?: Record<string, string>) => ReturnType<SearchService["search"]>;
}

export function searchHarness(): SearchHarness {
  const mocks = searchMocks();
  const { prisma, vectors, keywords, popular, spelling } = mocks;
  const db = prisma as unknown as PrismaService;
  const vectorSearch = vectors as unknown as VectorSearchService;
  // Live discovery off: these tests rank the shop's own books (live-candidates.spec.ts).
  const candidates = {
    gather: () => Promise.resolve(0),
    byIsbn: () => Promise.resolve(false),
  } as unknown as LiveCandidatesService;
  const ranker = new SearchRanker(
    new AuthorResolver(db),
    mocks.queryVectors as unknown as QueryVectorService,
    new CandidateListsService(
      vectorSearch,
      keywords as unknown as KeywordSearchService,
      popular as unknown as PopularBooksService,
    ),
    mocks.editions as unknown as SearchEditionsService,
    new HardConstraintGuard(db),
  );
  const books = new SearchResultBooks(db);
  const fallback = new SearchFallback(
    popular as unknown as PopularBooksService,
    spelling as unknown as SpellingService,
    ranker,
    books,
    new RelatedGenres(db, mocks.genres as unknown as GenresService, vectorSearch),
  );
  const service = new SearchService(
    new IsbnSearch(db, candidates),
    new SearchPipeline(candidates, ranker, books, fallback),
    mocks.cache as unknown as SearchCache,
    mocks.searchLog as unknown as SearchLogService,
  );
  const search = (q: string, extra: Record<string, string> = {}) =>
    service.search(searchQuerySchema.parse({ q, ...extra }));

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.reset();
  });

  return { ...mocks, search };
}
