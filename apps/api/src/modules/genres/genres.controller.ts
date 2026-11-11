import { Controller, Get } from "@nestjs/common";
import { ZodResponse } from "nestjs-zod";

import { ResponseDto } from "../../common/validation.js";
import { GenresService } from "./genres.service.js";

class GenreTreeResponse extends ResponseDto("genres.tree") {}

@Controller("genres")
export class GenresController {
  constructor(private readonly genres: GenresService) {}

  @Get()
  @ZodResponse({ type: GenreTreeResponse })
  tree() {
    return this.genres.tree();
  }
}
