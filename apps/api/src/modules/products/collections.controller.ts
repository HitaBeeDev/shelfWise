import { Controller, Get, Param } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseCache } from "../../cache/response-cache.js";
import { ResponseDto } from "../../common/validation.js";
import {
  COLLECTION_TAGS,
  collectionCacheKey,
  COLLECTIONS_TTL_SECONDS,
  collectionsCacheKey,
} from "./catalog-cache.js";
import { berlinToday, CollectionsService } from "./collections.service.js";

class CollectionListResponse extends ResponseDto("collections.list") {}
class CollectionResponse extends ResponseDto("collections.get") {}

/** Curated shelves (CHECKLIST 25.2), public and cache-aside like the rest of the catalog. */
@Controller("collections")
export class CollectionsController {
  constructor(
    private readonly collections: CollectionsService,
    private readonly cache: ResponseCache,
  ) {}

  @Get()
  @ZodResponse({ type: CollectionListResponse })
  list() {
    const day = berlinToday();
    return this.cache.wrap(
      collectionsCacheKey(day),
      { ttlSeconds: COLLECTIONS_TTL_SECONDS, tags: COLLECTION_TAGS },
      () => this.collections.live(day),
    );
  }

  @Get(":slug")
  @ZodResponse({ type: CollectionResponse })
  get(@Param("slug") slug: string) {
    const day = berlinToday();
    return this.cache.wrap(
      collectionCacheKey(slug, day),
      { ttlSeconds: COLLECTIONS_TTL_SECONDS, tags: COLLECTION_TAGS },
      () => this.collections.get(slug, day),
    );
  }
}
