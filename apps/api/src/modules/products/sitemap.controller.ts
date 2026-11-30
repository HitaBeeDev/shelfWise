import { Controller, Get } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseCache } from "../../cache/response-cache.js";
import { ResponseDto } from "../../common/validation.js";
import { SITEMAP_CACHE } from "./catalog-cache.js";
import { SitemapService } from "./sitemap.service.js";

class SitemapResponse extends ResponseDto("sitemap.entries") {}

/** The public pages' slugs for the web app's sitemap.xml (public, cache-aside). */
@Controller("sitemap")
export class SitemapController {
  constructor(
    private readonly sitemap: SitemapService,
    private readonly cache: ResponseCache,
  ) {}

  @Get()
  @ZodResponse({ type: SitemapResponse })
  entries() {
    return this.cache.wrap(SITEMAP_CACHE.key, SITEMAP_CACHE, () => this.sitemap.entries());
  }
}
