import { Controller, Get, Param, Query } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { QueryDto, ResponseDto } from "../../common/validation.js";
import { ProductsService } from "./products.service.js";

class BookListQuery extends QueryDto("books.list") {}
class BookListResponse extends ResponseDto("books.list") {}
class BookDetailResponse extends ResponseDto("books.get") {}

@Controller("books")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ZodResponse({ type: BookListResponse })
  list(@Query() query: BookListQuery) {
    return this.products.list(query);
  }

  @Get(":slug")
  @ZodResponse({ type: BookDetailResponse })
  get(@Param("slug") slug: string) {
    return this.products.get(slug);
  }
}
