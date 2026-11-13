import { Controller, Get } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseCache } from "../../cache/response-cache.js";
import { ResponseDto } from "../../common/validation.js";
import { GENRES_CACHE } from "../products/catalog-cache.js";
import { GenresService } from "./genres.service.js";

class GenreTreeResponse extends ResponseDto("genres.tree") {}

@Controller("genres")
export class GenresController {
  constructor(
    private readonly genres: GenresService,
    private readonly cache: ResponseCache,
  ) {}

  /** Cache-aside (CHECKLIST 16): admin book writes invalidate `genres`. */
  @Get()
  @ZodResponse({ type: GenreTreeResponse })
  tree() {
    return this.cache.wrap(GENRES_CACHE.key, GENRES_CACHE, () => this.genres.tree());
  }
}
