import { Controller, Get, Param } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseDto } from "../../common/validation.js";
import { AuthorsService } from "./authors.service.js";

class AuthorDetailResponse extends ResponseDto("authors.get") {}

@Controller("authors")
export class AuthorsController {
  constructor(private readonly authors: AuthorsService) {}

  @Get(":slug")
  @ZodResponse({ type: AuthorDetailResponse })
  get(@Param("slug") slug: string) {
    return this.authors.get(slug);
  }
}
