import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from "@nestjs/common";
import type { Request } from "express";
import { ZodResponse } from "nestjs-zod";

import { requestUser } from "../../common/request-user.js";
import { BodyDto, ResponseDto } from "../../common/validation.js";
import { DismissalsService } from "./dismissals.service.js";

class CountResponse extends ResponseDto("account.dismissals") {}
class DismissBody extends BodyDto("account.dismiss") {}

/** "Not interested" on personal suggestions (CHECKLIST 25.2): signed-in only. */
@Controller("account/dismissed")
export class DismissalsController {
  constructor(private readonly dismissals: DismissalsService) {}

  @Get()
  @ZodResponse({ type: CountResponse })
  count(@Req() req: Request) {
    return this.dismissals.count(requestUser(req)!.id);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  dismiss(@Req() req: Request, @Body() body: DismissBody) {
    return this.dismissals.dismiss(requestUser(req)!.id, body.productId);
  }

  @Delete(":productId")
  @HttpCode(HttpStatus.NO_CONTENT)
  undismiss(@Req() req: Request, @Param("productId") productId: string) {
    return this.dismissals.undismiss(requestUser(req)!.id, productId);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  clear(@Req() req: Request) {
    return this.dismissals.clear(requestUser(req)!.id);
  }
}
