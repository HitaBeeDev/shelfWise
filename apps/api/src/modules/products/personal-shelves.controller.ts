import { Controller, Get, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { QueryDto, ResponseDto } from "../../common/validation.js";
import { PersonalShelvesService } from "./personal-shelves.service.js";

class ShelvesQuery extends QueryDto("personal.shelves") {}
class ShelvesResponse extends ResponseDto("personal.shelves") {}

/**
 * The homepage's personal shelves (CHECKLIST 25.2): signed in or not ("optional"). Not
 * cached: the answer is per reader.
 */
@Controller("personal")
export class PersonalShelvesController {
  constructor(private readonly shelves: PersonalShelvesService) {}

  @Get("shelves")
  @ZodResponse({ type: ShelvesResponse })
  list(@Req() req: Request, @Query() query: ShelvesQuery) {
    return this.shelves.shelves(requestUser(req), query.viewed, query.hidden);
  }
}
