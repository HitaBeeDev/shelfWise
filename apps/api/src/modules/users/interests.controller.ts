import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { InterestsService } from "./interests.service.js";

class InterestsResponse extends ResponseDto("account.interests") {}
class InterestsBody extends BodyDto("account.updateInterests") {}
class UpdatedInterestsResponse extends ResponseDto("account.updateInterests") {}

/** Settings → Your interests (CHECKLIST 25.2): signed-in only (401 otherwise). */
@Controller("account/interests")
export class InterestsController {
  constructor(private readonly interests: InterestsService) {}

  @Get()
  @ZodResponse({ type: InterestsResponse })
  get(@Req() req: Request) {
    return this.interests.get(requestUser(req)!.id);
  }

  @Patch()
  @ZodResponse({ type: UpdatedInterestsResponse })
  update(@Req() req: Request, @Body() body: InterestsBody) {
    return this.interests.replace(requestUser(req)!.id, body);
  }
}
