import { Controller, Get, Param, Req } from "@nestjs/common";
import { cacheTags } from "@shelfwise/shared";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { ResponseCache } from "../../cache/response-cache.js";
import { requestUser } from "../../common/request-user.js";
import { ResponseDto } from "../../common/validation.js";
import { SERIES_TTL_SECONDS, seriesCacheKey } from "./catalog-cache.js";
import { SeriesService } from "./series.service.js";

class SeriesDetailResponse extends ResponseDto("series.get") {}
class SeriesOwnedResponse extends ResponseDto("series.owned") {}

/** `series.get` (public, cached) and `series.owned` (signed in) (CHECKLIST 25.5). */
@Controller("series/:slug")
export class SeriesController {
  constructor(
    private readonly series: SeriesService,
    private readonly cache: ResponseCache,
  ) {}

  @Get()
  @ZodResponse({ type: SeriesDetailResponse })
  get(@Param("slug") slug: string) {
    // Stock and prices are on it, so any book change drops it.
    return this.cache.wrap(
      seriesCacheKey(slug),
      { ttlSeconds: SERIES_TTL_SECONDS, tags: [cacheTags.books] },
      () => this.series.get(slug),
    );
  }

  @Get("owned")
  @ZodResponse({ type: SeriesOwnedResponse })
  owned(@Req() req: Request, @Param("slug") slug: string) {
    return this.series.owned(requestUser(req)!.id, slug);
  }
}
