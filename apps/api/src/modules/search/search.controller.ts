import { Controller, Get, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto } from "../../common/validation.js";
import { SearchService } from "./search.service.js";

class SearchQuery extends QueryDto("search.query") {}
class SearchResponse extends ResponseDto("search.query") {}

@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @ZodResponse({ type: SearchResponse })
  search(@Query() query: SearchQuery) {
    return this.searchService.search(query);
  }
}
