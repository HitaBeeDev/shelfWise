import { Body, Controller, Get, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { PersonalizationService } from "./personalization.service.js";

class StateResponse extends ResponseDto("account.personalization") {}
class UpdateBody extends BodyDto("account.updatePersonalization") {}
class UpdatedResponse extends ResponseDto("account.updatePersonalization") {}

/** Settings → Personalised suggestions (CHECKLIST 25.2): signed-in only. */
@Controller("account/personalization")
export class PersonalizationController {
  constructor(private readonly personalization: PersonalizationService) {}

  @Get()
  @ZodResponse({ type: StateResponse })
  get(@Req() req: Request) {
    return this.personalization.get(requestUser(req)!.id);
  }

  @Patch()
  @ZodResponse({ type: UpdatedResponse })
  update(@Req() req: Request, @Body() body: UpdateBody) {
    return this.personalization.update(requestUser(req)!.id, body.enabled);
  }
}
