import { Controller, Get, Param, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseCache } from "../../cache/response-cache.js";
import { QueryDto, ResponseDto } from "../../common/validation.js";
import { BookDetailService } from "./book-detail/book-detail.service.js";
import { SimilarBooksService } from "./book-detail/similar-books.service.js";
import { CatalogFacetsService } from "./catalog/catalog-facets.service.js";
import { CatalogListService } from "./catalog/catalog-list.service.js";
import {
  BOOK_DETAIL_TTL_SECONDS,
  BOOK_LIST_FALLBACK_TTL_SECONDS,
  BOOK_LIST_TAGS,
  BOOK_LIST_TTL_SECONDS,
  bookDetailCacheKey,
  bookDetailTags,
  bookListCacheKey,
  FACETS_TTL_SECONDS,
  facetsCacheKey,
  SIMILAR_TTL_SECONDS,
  similarCacheKey,
  similarTags,
} from "./catalog-cache.js";

class BookListQuery extends QueryDto("books.list") {}
class BookListResponse extends ResponseDto("books.list") {}
class BookDetailResponse extends ResponseDto("books.get") {}
class CatalogFacetsQuery extends QueryDto("books.facets") {}
class CatalogFacetsResponse extends ResponseDto("books.facets") {}
class SimilarBooksResponse extends ResponseDto("books.similar") {}

@Controller("books")
export class ProductsController {
  constructor(
    private readonly catalog: CatalogListService,
    private readonly facetsService: CatalogFacetsService,
    private readonly books: BookDetailService,
    private readonly similarBooks: SimilarBooksService,
    private readonly cache: ResponseCache,
  ) {}

  @Get()
  @ZodResponse({ type: BookListResponse })
  list(@Query() query: BookListQuery) {
    return this.cache.wrap(
      bookListCacheKey(query),
      {
        ttlSeconds: (page) =>
          page.catalog.source === "shop" && page.catalog.reason === "unavailable"
            ? BOOK_LIST_FALLBACK_TTL_SECONDS
            : BOOK_LIST_TTL_SECONDS,
        tags: BOOK_LIST_TAGS,
      },
      () => this.catalog.list(query),
    );
  }

  /** Declared before `:slug`, which would take "facets" for a book. */
  @Get("facets")
  @ZodResponse({ type: CatalogFacetsResponse })
  facets(@Query() query: CatalogFacetsQuery) {
    return this.cache.wrap(
      facetsCacheKey(query.genre),
      { ttlSeconds: FACETS_TTL_SECONDS, tags: BOOK_LIST_TAGS },
      () => this.facetsService.facets(query.genre),
    );
  }

  @Get(":slug")
  @ZodResponse({ type: BookDetailResponse })
  get(@Param("slug") slug: string) {
    return this.cache.wrap(
      bookDetailCacheKey(slug),
      { ttlSeconds: BOOK_DETAIL_TTL_SECONDS, tags: (book) => bookDetailTags(slug, book.work.id) },
      () => this.books.get(slug),
    );
  }

  @Get(":slug/similar")
  @ZodResponse({ type: SimilarBooksResponse })
  similar(@Param("slug") slug: string) {
    return this.cache.wrap(
      similarCacheKey(slug),
      { ttlSeconds: SIMILAR_TTL_SECONDS, tags: similarTags(slug) },
      () => this.similarBooks.similar(slug),
    );
  }
}
