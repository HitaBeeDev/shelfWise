import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch, Req } from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { signedInUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { RecentlyViewedService } from "./recently-viewed.service.js";

class StateResponse extends ResponseDto("account.recentlyViewed") {}
class UpdateBody extends BodyDto("account.updateRecentlyViewed") {}
class UpdatedResponse extends ResponseDto("account.updateRecentlyViewed") {}

@Controller("account/recently-viewed")
export class RecentlyViewedController {
  constructor(private readonly recent: RecentlyViewedService) {}

  @Get()
  @ZodResponse({ type: StateResponse })
  get(@Req() req: Request) {
    return this.recent.get(signedInUser(req).id);
  }

  @Patch()
  @ZodResponse({ type: UpdatedResponse })
  update(@Req() req: Request, @Body() body: UpdateBody) {
    return this.recent.update(signedInUser(req).id, body);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  clear(@Req() req: Request) {
    return this.recent.clear(signedInUser(req).id);
  }
}
