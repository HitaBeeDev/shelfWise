import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { BodyDto, QueryDto, ResponseDto } from "../../common/validation.js";
import { PopularSearchesService } from "./popular-searches.service.js";
import { SearchService } from "./search.service.js";
import { SearchLogService } from "./search-log.service.js";
import { SuggestService } from "./suggest.service.js";

class SearchQuery extends QueryDto("search.query") {}
class SearchResponse extends ResponseDto("search.query") {}
class SuggestQuery extends QueryDto("search.suggest") {}
class SuggestResponse extends ResponseDto("search.suggest") {}
class SearchClickBody extends BodyDto("search.click") {}
class PopularResponse extends ResponseDto("search.popular") {}

@Controller("search")
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly searchLog: SearchLogService,
    private readonly suggestService: SuggestService,
    private readonly popularSearches: PopularSearchesService,
  ) {}

  @Get()
  @ZodResponse({ type: SearchResponse })
  search(@Query() query: SearchQuery) {
    return this.searchService.search(query);
  }

  /** The dropdown under the search box: books and authors, typos allowed. */
  @Get("suggest")
  @ZodResponse({ type: SuggestResponse })
  suggest(@Query() query: SuggestQuery) {
    return this.suggestService.suggest(query.q);
  }

  /** The empty search box's "Popular searches", from the search logs. */
  @Get("popular")
  @ZodResponse({ type: PopularResponse })
  popular() {
    return this.popularSearches.popular();
  }

  /** A result was opened: recorded on the search's log row, for click-through. */
  @Post("clicks")
  @HttpCode(HttpStatus.NO_CONTENT)
  click(@Body() body: SearchClickBody) {
    return this.searchLog.recordClick(body);
  }
}
