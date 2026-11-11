import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, QueryDto, ResponseDto } from "../../common/validation.js";
import { SearchService } from "./search.service.js";
import { SearchLogService } from "./search-log.service.js";

class SearchQuery extends QueryDto("search.query") {}
class SearchResponse extends ResponseDto("search.query") {}
class SearchClickBody extends BodyDto("search.click") {}

@Controller("search")
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly searchLog: SearchLogService,
  ) {}

  @Get()
  @ZodResponse({ type: SearchResponse })
  search(@Query() query: SearchQuery) {
    return this.searchService.search(query);
  }

  /** A result was opened: recorded on the search's log row, for click-through. */
  @Post("clicks")
  @HttpCode(HttpStatus.NO_CONTENT)
  click(@Body() body: SearchClickBody) {
    return this.searchLog.recordClick(body);
  }
}
