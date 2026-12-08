import { Controller, Get, Param, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto } from "../../common/validation.js";
import { ReviewsService } from "./reviews.service.js";

class ReviewListQuery extends QueryDto("books.reviews") {}
class ReviewListResponse extends ResponseDto("books.reviews") {}

/**
 * Known gap: `books.createReview` is in the contract and ReviewsService.upsert exists, but
 * no route calls it yet.
 */
@Controller("books/:slug/reviews")
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ZodResponse({ type: ReviewListResponse })
  list(@Param("slug") slug: string, @Query() query: ReviewListQuery) {
    return this.reviews.list(slug, query);
  }
}
